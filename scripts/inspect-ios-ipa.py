"""Read this project's unsigned, standalone iOS release IPA without extracting it."""

import json
import plistlib
import re
import stat
import struct
import sys
import unicodedata
import zipfile
import zlib
from xml.parsers.expat import ExpatError


# Review changes against both clients before publishing any new permission.
# https://faq.altstore.io/developers/make-a-source#app-permissions
REVIEWED_PRIVACY = {
    "NSCameraUsageDescription",
    "NSFaceIDUsageDescription",
    "NSMicrophoneUsageDescription",
    "NSPhotoLibraryUsageDescription",
}


def app_root(archive):
    """The release jobs zip a single Payload/*.app directory."""
    entries = archive.infolist()
    if len(entries) > 10_000 or sum(i.file_size for i in entries) > 256 * 1024**2:
        raise ValueError("IPA exceeds release archive limits")
    roots, seen = set(), set()
    for entry in entries:
        path = entry.orig_filename
        name = unicodedata.normalize("NFD", path.removesuffix("/")).casefold()
        parts = name.split("/")
        kind = stat.S_IFMT(entry.external_attr >> 16)
        if (
            path != entry.filename or "\\" in path or ":" in path
            or any(part in ("", ".", "..") for part in parts)
            or kind not in (0, stat.S_IFREG, stat.S_IFDIR)
            or entry.flag_bits & 1 or name in seen
        ):
            raise ValueError("Unsafe or duplicate IPA entry")
        seen.add(name)
        if path == "Payload/":
            continue
        if not re.match(r"^Payload/[^/]+\.app/", path):
            raise ValueError("Unexpected entry outside Payload/*.app")
        roots.add(path.split("/")[1])
        if any(p.endswith((".app", ".appex")) for p in parts[2:]):
            raise ValueError("App extensions or nested apps require permissions review")
        if "_codesignature" in parts or name.endswith((".entitlements", ".mobileprovision")):
            raise ValueError("Signing metadata or entitlements require review")
    if len(roots) != 1:
        raise ValueError("Expected exactly one Payload/*.app")
    return f"Payload/{roots.pop()}/"


def check_unsigned(executable):
    """Only the thin arm64 device executable produced by our unsigned job is supported.

    The build job also checks the deployment target of all bundled frameworks
    with verify-ios-min-version.mjs before creating the archive.
    """
    magic, cpu, _, filetype, count, size, _, _ = struct.unpack("<8I", executable.read(32))
    if (magic, cpu, filetype) != (0xFEEDFACF, 0x0100000C, 2) or size > 1024**2:
        raise ValueError("Expected an arm64 Mach-O executable")
    commands = executable.read(size)
    offset = 0
    has_ios_version = False
    for _ in range(count):
        cmd, length = struct.unpack_from("<II", commands, offset)
        if length < 8 or offset + length > len(commands):
            raise ValueError("Invalid Mach-O load command")
        data = commands[offset:offset + length]
        # LC_CODE_SIGNATURE or embedded __TEXT entitlement sections. Do not
        # silently claim that signed builds or unreviewed capabilities are empty.
        if cmd == 0x1D or (cmd == 0x19 and (b"__entitlements" in data or b"__ents_der" in data)):
            raise ValueError("Signed binary or embedded entitlements require review")
        if cmd == 0x32:  # LC_BUILD_VERSION
            platform, minimum, _, _ = struct.unpack_from("<4I", data, 8)
            if platform != 2 or not 0 < minimum <= 0x00100400:
                raise ValueError("Expected an iOS device binary supporting 16.4")
            has_ios_version = True
        offset += length
    if not has_ios_version or offset != size:
        raise ValueError("Incomplete Mach-O iOS build metadata")


def inspect(archive):
    root = app_root(archive)
    if archive.getinfo(root + "Info.plist").file_size > 1024**2:
        raise ValueError("Info.plist exceeds size limit")
    info = plistlib.loads(archive.read(root + "Info.plist"))
    if not isinstance(info, dict):
        raise ValueError("Invalid Info.plist")

    def field(key, pattern):
        value = info.get(key)
        if not isinstance(value, str) or not re.fullmatch(pattern, value, re.ASCII):
            raise ValueError(f"Invalid or missing Info.plist {key}")
        return value

    executable = field("CFBundleExecutable", r"[\w-]+")
    with archive.open(root + executable) as binary:
        check_unsigned(binary)
    if not archive.getinfo(root + "main.jsbundle").file_size:
        raise ValueError("Empty main.jsbundle")
    if archive.testzip() is not None:
        raise ValueError("Damaged IPA entry")

    privacy = {k: v for k, v in info.items() if "UsageDescription" in k}
    if privacy.keys() != REVIEWED_PRIVACY:
        raise ValueError("Privacy usage declarations changed, review permissions before publishing")
    if not all(isinstance(v, str) and v.strip() for v in privacy.values()):
        raise ValueError("Missing privacy usage description")
    return {
        "bundleIdentifier": field("CFBundleIdentifier", r"com\.macrohardtodo\.app"),
        "version": field("CFBundleShortVersionString", r"\d+\.\d+\.\d+(?:-beta\.\d+(?:\.ci\.\d+\.\d+)?)?"),
        "buildVersion": field("CFBundleVersion", r"\d+(?:\.\d+){0,2}"),
        "minOSVersion": field("MinimumOSVersion", r"16\.4(?:\.0)?"),
        "appPermissions": {"privacy": privacy, "entitlements": []},
    }


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: inspect-ios-ipa.py <unsigned.ipa>")
    try:
        with zipfile.ZipFile(sys.argv[1]) as ipa:
            print(json.dumps(inspect(ipa), sort_keys=True))
    except KeyError as exc:
        sys.exit(f"Missing IPA file: {exc.args[0]!r}")
    except ValueError as exc:
        sys.exit(f"Invalid IPA: {exc}")
    except (OSError, EOFError, TypeError, RuntimeError, zipfile.BadZipFile, struct.error,
            zlib.error, ExpatError, plistlib.InvalidFileException) as exc:
        sys.exit(f"Unreadable IPA, Info.plist or Mach-O binary ({type(exc).__name__})")
