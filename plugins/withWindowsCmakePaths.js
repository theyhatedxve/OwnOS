const { withAppBuildGradle } = require('expo/config-plugins');

// Shorten generated C++ object paths before Ninja hits the Windows path limit.
module.exports = function withWindowsCmakePaths(config) {
  return withAppBuildGradle(config, (mod) => {
    const gradle = mod.modResults;
    const argument = '-DCMAKE_OBJECT_PATH_MAX=240';
    if (gradle.contents.includes(argument)) return mod;

    const anchor = /defaultConfig\s*\{/;
    if (gradle.language !== 'groovy' || !anchor.test(gradle.contents)) {
      throw new Error('Cannot locate the Android Gradle defaultConfig block.');
    }
    gradle.contents = gradle.contents.replace(anchor, `$&
        if (System.getProperty("os.name").startsWith("Windows")) {
            externalNativeBuild.cmake.arguments "${argument}"
        }`);
    return mod;
  });
};
