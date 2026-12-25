const TARGET_IOS_VERSION = "16.2";
const PRE_AUTOLINK_MARKER = "# macrohard-todo: ios-deployment-target-compat-pre";
const POST_INSTALL_MARKER = "# macrohard-todo: ios-deployment-target-compat-post";

function parseVersionParts(raw) {
  if (typeof raw !== "string" && typeof raw !== "number") {
    return null;
  }
  const cleaned = String(raw).trim().replace(/^['"]|['"]$/g, "");
  if (!/^\d+(?:\.\d+)*$/.test(cleaned)) {
    return null;
  }
  return cleaned.split(".").map((part) => Number.parseInt(part, 10));
}

function compareVersions(a, b) {
  const partsA = parseVersionParts(a);
  const partsB = parseVersionParts(b);
  if (!partsA || !partsB) {
    throw new Error(
      `withIosDeploymentTargetCompat: cannot compare non-numeric versions "${a}" and "${b}"`,
    );
  }
  const len = Math.max(partsA.length, partsB.length);
  for (let i = 0; i < len; i += 1) {
    const va = partsA[i] ?? 0;
    const vb = partsB[i] ?? 0;
    if (va !== vb) {
      return va > vb ? 1 : -1;
    }
  }
  return 0;
}

function isVersionGreaterThan(candidate, floor) {
  if (!parseVersionParts(candidate) || !parseVersionParts(floor)) {
    return false;
  }
  return compareVersions(candidate, floor) > 0;
}

function applyPodfileProperties(currentProps, targetVersion = TARGET_IOS_VERSION) {
  return {
    ...(currentProps ?? {}),
    "ios.deploymentTarget": targetVersion,
    // Bundled Expo SDK 58 precompiled xcframeworks carry Mach-O LC_BUILD_VERSION
    // minos=16.4.0 and -target arm64-apple-ios16.4, so Expo modules must build
    // from source while React-Core-prebuilt (minos=15.1) remains enabled.
    EXPO_USE_PRECOMPILED_MODULES: "false",
  };
}

function clampXcodeProjectDeploymentTarget(project, targetVersion = TARGET_IOS_VERSION) {
  const section =
    typeof project?.pbxXCBuildConfigurationSection === "function"
      ? project.pbxXCBuildConfigurationSection()
      : null;
  if (!section || typeof section !== "object") {
    throw new Error(
      "withIosDeploymentTargetCompat: invalid Xcode project (missing pbxXCBuildConfigurationSection)",
    );
  }

  for (const [key, item] of Object.entries(section)) {
    if (key.endsWith("_comment") || item?.isa !== "XCBuildConfiguration") {
      continue;
    }
    const settings = item.buildSettings;
    if (!settings || settings.IPHONEOS_DEPLOYMENT_TARGET === undefined) {
      continue;
    }
    const raw = String(settings.IPHONEOS_DEPLOYMENT_TARGET);
    if (!isVersionGreaterThan(raw, targetVersion)) {
      continue;
    }
    const isQuoted =
      (raw.startsWith('"') && raw.endsWith('"')) ||
      (raw.startsWith("'") && raw.endsWith("'"));
    settings.IPHONEOS_DEPLOYMENT_TARGET = isQuoted
      ? `${raw[0]}${targetVersion}${raw[raw.length - 1]}`
      : targetVersion;
  }

  return project;
}

function lowerPodspecIosTarget(content, targetVersion = TARGET_IOS_VERSION) {
  return content
    .replace(/(:\bios\s*=>\s*)(['"])(\d+(?:\.\d+)*)\2/g, (match, prefix, quote, ver) =>
      isVersionGreaterThan(ver, targetVersion) ? `${prefix}${quote}${targetVersion}${quote}` : match,
    )
    .replace(
      /(^|[{,\s])(\bios:\s*)(['"])(\d+(?:\.\d+)*)\3/gm,
      (match, lead, prefix, quote, ver) =>
        isVersionGreaterThan(ver, targetVersion)
          ? `${lead}${prefix}${quote}${targetVersion}${quote}`
          : match,
    )
    .replace(
      /(\.\bios\.deployment_target\s*=\s*)(['"])(\d+(?:\.\d+)*)\2/g,
      (match, prefix, quote, ver) =>
        isVersionGreaterThan(ver, targetVersion)
          ? `${prefix}${quote}${targetVersion}${quote}`
          : match,
    );
}

function lowerPackageSwiftIosTarget(content, targetVersion = TARGET_IOS_VERSION) {
  return content.replace(
    /(\.\biOS\(\s*")(\d+(?:\.\d+)*)("\s*\))/g,
    (match, prefix, ver, suffix) =>
      isVersionGreaterThan(ver, targetVersion) ? `${prefix}${targetVersion}${suffix}` : match,
  );
}

function buildPreAutolinkRubyBlock(targetVersion) {
  return [
    PRE_AUTOLINK_MARKER,
    "begin",
    `  mht_min_ios = Gem::Version.new('${targetVersion}')`,
    "  mht_nm_roots = [File.expand_path('../node_modules', __dir__)]",
    "  mht_expo_pkg = `node --print \"require.resolve('expo/package.json')\" 2>/dev/null`.strip",
    "  if !mht_expo_pkg.empty? && File.exist?(mht_expo_pkg)",
    "    mht_nm_roots << File.dirname(File.dirname(File.expand_path(mht_expo_pkg)))",
    "  end",
    "  mht_skip_dirs = ['node_modules', 'prebuilds', '.git', '.build', '.DerivedData', '.swiftpm']",
    "  mht_pkg_dirs = []",
    "  mht_nm_roots.uniq.each do |nm_root|",
    "    next unless File.directory?(nm_root)",
    "    Dir.children(nm_root).sort.each do |entry|",
    "      full = File.join(nm_root, entry)",
    "      next unless File.directory?(full)",
    "      if entry == '@expo'",
    "        Dir.children(full).sort.each do |scoped|",
    "          scoped_full = File.join(full, scoped)",
    "          mht_pkg_dirs << (File.realpath(scoped_full) rescue scoped_full) if File.directory?(scoped_full)",
    "        end",
    "      elsif entry == 'expo' || entry.start_with?('expo-') || entry.start_with?('unimodules-')",
    "        mht_pkg_dirs << (File.realpath(full) rescue full)",
    "      end",
    "    end",
    "  end",
    "",
    "  mht_walk = lambda do |dir, &visit|",
    "    Dir.children(dir).sort.each do |name|",
    "      next if mht_skip_dirs.include?(name)",
    "      path = File.join(dir, name)",
    "      if File.symlink?(path)",
    "        next",
    "      elsif File.directory?(path)",
    "        mht_walk.call(path, &visit)",
    "      elsif File.file?(path)",
    "        visit.call(path, name)",
    "      end",
    "    end",
    "  end",
    "",
    "  mht_patched_specs = 0",
    "  mht_patched_spm = 0",
    "  mht_pkg_dirs.uniq.each do |pkg_dir|",
    "    mht_walk.call(pkg_dir) do |file_path, file_name|",
    "      if file_name.end_with?('.podspec')",
    "        raw = File.read(file_path)",
    "        updated = raw",
    `          .gsub(/(:\\bios\\s*=>\\s*)(['"])(\\d+(?:\\.\\d+)*)\\2/) { |m| Gem::Version.new($3) > mht_min_ios ? "#{$1}#{$2}${targetVersion}#{$2}" : m }`,
    `          .gsub(/(^|[{,\\s])(\\bios:\\s*)(['"])(\\d+(?:\\.\\d+)*)\\3/) { |m| Gem::Version.new($4) > mht_min_ios ? "#{$1}#{$2}#{$3}${targetVersion}#{$3}" : m }`,
    `          .gsub(/(\\.\\bios\\.deployment_target\\s*=\\s*)(['"])(\\d+(?:\\.\\d+)*)\\2/) { |m| Gem::Version.new($3) > mht_min_ios ? "#{$1}#{$2}${targetVersion}#{$2}" : m }`,
    "        if updated != raw",
    "          File.write(file_path, updated)",
    "          mht_patched_specs += 1",
    "        end",
    "      elsif file_name == 'Package.swift'",
    "        raw = File.read(file_path)",
    `        updated = raw.gsub(/(\\.\\biOS\\(\\s*")(\\d+(?:\\.\\d+)*)("\\s*\\))/) { |m| Gem::Version.new($2) > mht_min_ios ? "#{$1}${targetVersion}#{$3}" : m }`,
    "        if updated != raw",
    "          File.write(file_path, updated)",
    "          mht_patched_spm += 1",
    "          Dir.glob(File.join(File.dirname(file_path), 'Products', '*.xcframework', '*', '.build-hash')).each do |hash_file|",
    "            File.delete(hash_file) if File.exist?(hash_file)",
    "          end",
    "        end",
    "      end",
    "    end",
    "  end",
    "  if mht_patched_specs > 0 || mht_patched_spm > 0",
    `    puts "[MacroHardTodo] Lowered iOS floor to ${targetVersion} in #{mht_patched_specs} podspec(s) and #{mht_patched_spm} Package.swift file(s)"`,
    "  end",
    "end",
  ].join("\n");
}

function buildPostInstallRubyBlock(installerVar, indent, targetVersion) {
  return [
    `${indent}${POST_INSTALL_MARKER}`,
    `${indent}mht_post_min_ios = Gem::Version.new('${targetVersion}')`,
    `${indent}mht_projects = [${installerVar}.pods_project] + (${installerVar}.respond_to?(:generated_projects) ? ${installerVar}.generated_projects : [])`,
    `${indent}mht_projects.compact.uniq.each do |proj|`,
    `${indent}  proj.targets.each do |t|`,
    `${indent}    t.build_configurations.each do |bc|`,
    `${indent}      cur = bc.build_settings['IPHONEOS_DEPLOYMENT_TARGET']`,
    `${indent}      next if cur.nil? || cur.to_s.empty? || !Gem::Version.correct?(cur.to_s)`,
    `${indent}      if Gem::Version.new(cur.to_s) > mht_post_min_ios`,
    `${indent}        bc.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '${targetVersion}'`,
    `${indent}      end`,
    `${indent}    end`,
    `${indent}  end`,
    `${indent}end`,
  ].join("\n");
}

function findBalancedCallEnd(source, openParenIndex) {
  let depth = 0;
  let quote = null;
  for (let i = openParenIndex; i < source.length; i += 1) {
    const ch = source[i];
    if (quote) {
      if (ch === "\\" && i + 1 < source.length) {
        i += 1;
        continue;
      }
      if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (ch === "#") {
      while (i < source.length && source[i] !== "\n") {
        i += 1;
      }
      continue;
    }
    if (ch === "(") {
      depth += 1;
    } else if (ch === ")") {
      depth -= 1;
      if (depth === 0) {
        return i;
      }
    }
  }
  return -1;
}

function injectPostInstallHook(podfileContent, targetVersion) {
  if (podfileContent.includes(POST_INSTALL_MARKER)) {
    return podfileContent;
  }

  const postInstallMatch = /([ \t]*)post_install\s+do\s*\|\s*(\w+)\s*\|/.exec(podfileContent);
  if (!postInstallMatch) {
    throw new Error(
      "withIosDeploymentTargetCompat: could not find `post_install do |installer|` block in Podfile",
    );
  }

  const blockIndent = `${postInstallMatch[1]}  `;
  const installerVar = postInstallMatch[2];
  const afterPostInstallHeader = postInstallMatch.index + postInstallMatch[0].length;

  const rnCallRegex = /react_native_post_install\s*\(/g;
  rnCallRegex.lastIndex = afterPostInstallHeader;
  const rnCallMatch = rnCallRegex.exec(podfileContent);
  if (!rnCallMatch) {
    throw new Error(
      "withIosDeploymentTargetCompat: could not find `react_native_post_install(...)` inside Podfile post_install",
    );
  }

  const openParenIndex = podfileContent.indexOf("(", rnCallMatch.index);
  const closeParenIndex = findBalancedCallEnd(podfileContent, openParenIndex);
  if (closeParenIndex === -1) {
    throw new Error(
      "withIosDeploymentTargetCompat: unbalanced parentheses in `react_native_post_install(...)` in Podfile",
    );
  }

  const hookBlock = buildPostInstallRubyBlock(installerVar, blockIndent, targetVersion);
  return `${podfileContent.slice(0, closeParenIndex + 1)}\n${hookBlock}${podfileContent.slice(
    closeParenIndex + 1,
  )}`;
}

function applyPodfile(currentPodfile, targetVersion = TARGET_IOS_VERSION) {
  let next = currentPodfile;

  if (!next.includes(PRE_AUTOLINK_MARKER)) {
    next = `${buildPreAutolinkRubyBlock(targetVersion)}\n\n${next}`;
  }

  next = injectPostInstallHook(next, targetVersion);
  return next;
}

function withIosDeploymentTargetCompat(config, options = {}) {
  const targetVersion = options?.deploymentTarget ?? TARGET_IOS_VERSION;
  const {
    withPodfile,
    withPodfileProperties,
    withXcodeProject,
  } = require("expo/config-plugins");

  config = withPodfileProperties(config, (modConfig) => {
    modConfig.modResults = applyPodfileProperties(modConfig.modResults, targetVersion);
    return modConfig;
  });

  config = withXcodeProject(config, (modConfig) => {
    modConfig.modResults = clampXcodeProjectDeploymentTarget(
      modConfig.modResults,
      targetVersion,
    );
    return modConfig;
  });

  config = withPodfile(config, (modConfig) => {
    modConfig.modResults.contents = applyPodfile(
      modConfig.modResults.contents,
      targetVersion,
    );
    return modConfig;
  });

  return config;
}

withIosDeploymentTargetCompat.TARGET_IOS_VERSION = TARGET_IOS_VERSION;
withIosDeploymentTargetCompat.PRE_AUTOLINK_MARKER = PRE_AUTOLINK_MARKER;
withIosDeploymentTargetCompat.POST_INSTALL_MARKER = POST_INSTALL_MARKER;
withIosDeploymentTargetCompat.compareVersions = compareVersions;
withIosDeploymentTargetCompat.isVersionGreaterThan = isVersionGreaterThan;
withIosDeploymentTargetCompat.applyPodfileProperties = applyPodfileProperties;
withIosDeploymentTargetCompat.clampXcodeProjectDeploymentTarget =
  clampXcodeProjectDeploymentTarget;
withIosDeploymentTargetCompat.lowerPodspecIosTarget = lowerPodspecIosTarget;
withIosDeploymentTargetCompat.lowerPackageSwiftIosTarget = lowerPackageSwiftIosTarget;
withIosDeploymentTargetCompat.applyPodfile = applyPodfile;

module.exports = withIosDeploymentTargetCompat;
