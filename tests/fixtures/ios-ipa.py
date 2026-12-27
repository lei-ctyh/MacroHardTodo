"""Build a tiny deterministic IPA fixture. It contains no runnable code."""

import plistlib
import stat
import struct
import sys
import zipfile


def make_fixture(path, version="0.4.3-beta.2.ci.41.1", case="valid"):
    info = {
        "CFBundleIdentifier": "com.macrohardtodo.app",
        "CFBundleShortVersionString": version,
        "CFBundleVersion": "6",
        "MinimumOSVersion": "16.4",
        "CFBundleExecutable": "Demo",
        "NSCameraUsageDescription": "拍摄任务附件",
        "NSMicrophoneUsageDescription": "Microphone",
        "NSPhotoLibraryUsageDescription": "Photos",
        "NSFaceIDUsageDescription": "Face ID",
    }
    if case == "wrong-id":
        info["CFBundleIdentifier"] = "com.example.unrelated"
    if case == "wrong-os":
        info["MinimumOSVersion"] = "17.0"
    if case == "missing-privacy":
        del info["NSCameraUsageDescription"]
    if case == "blank-privacy":
        info["NSMicrophoneUsageDescription"] = "  "
    if case == "new-privacy":
        info["NSContactsUsageDescription"] = "Contacts"
    minimum = 0x00110000 if case == "higher-target" else 0x00100400
    commands = struct.pack("<6I", 0x32, 24, 2, minimum, 0, 0)
    if case == "signed":
        commands += struct.pack("<4I", 0x1D, 16, 0, 0)
    header = struct.pack("<8I", 0xFEEDFACF, 0x0100000C, 0, 2, 1 + int(case == "signed"), len(commands), 0, 0)
    fmt = plistlib.FMT_XML if case == "xml" else plistlib.FMT_BINARY
    files = {"Demo": header + commands, "Info.plist": plistlib.dumps(info, fmt=fmt), "main.jsbundle": b"test"}
    if case == "dev":
        del files["main.jsbundle"]
    if case == "empty-js":
        files["main.jsbundle"] = b""
    if case == "extension":
        files["PlugIns/Widget.appex/Info.plist"] = b"widget"
    if case == "path":
        files["../unsafe"] = b"invalid"
    if case == "duplicate":
        files["info.plist"] = b"invalid"
    with zipfile.ZipFile(path, "w") as archive:
        for name, content in files.items():
            entry = zipfile.ZipInfo("Payload/Demo.app/" + name)
            entry.create_system = 3
            if case == "link" and name == "Demo":
                entry.external_attr = stat.S_IFLNK << 16
            archive.writestr(entry, content)
        if case == "second-app":
            archive.writestr(zipfile.ZipInfo("Payload/Other.app/Info.plist"), files["Info.plist"])


if __name__ == "__main__":
    make_fixture(*sys.argv[1:])
