import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import { expect, it } from "vitest";

const plugins = new URL("../apps/mobile/plugins/", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, plugins), "utf8");
const widget = "android-widget/java/com/macrohardtodo/app/widget/";

it("registers one protected quick settings tile with the private widget sheet", () => {
  // Root CI installs no Expo dependencies. Run the actual manifest mod twice.
  const require = createRequire(import.meta.url);
  const module = { exports: (_config: unknown) => {} };
  runInNewContext(read("withAndroidTodoWidget.js"), {
    module,
    __dirname: plugins.pathname,
    require: (name: string) => name === "expo/config-plugins" ? {
      withAndroidManifest: (config: unknown, mod: Function) => mod(config),
      withDangerousMod: (config: unknown) => config,
    } : require(name),
  });
  const application = { service: [], activity: [] };
  const config = { modResults: { manifest: { application: [application] } } };
  module.exports(config);
  module.exports(config);
  const tiles = application.service.filter((service: { $: Record<string, string> }) =>
    service.$["android:name"] === ".widget.QuickAddTileService");
  expect(tiles).toMatchObject([{
    $: {
      "android:exported": "true",
      "android:permission": "android.permission.BIND_QUICK_SETTINGS_TILE",
      "android:label": "@string/widget_add_title",
      "android:icon": "@drawable/ic_widget_check_mark",
    },
    "intent-filter": [{ action: [{ $: { "android:name": "android.service.quicksettings.action.QS_TILE" } }] }],
  }]);
  expect(application.activity).toContainEqual(expect.objectContaining({
    $: expect.objectContaining({ "android:name": ".widget.TodoV6QuickAddActivity", "android:exported": "false" }),
  }));
  expect(read(`${widget}QuickAddTileService.kt`)).toContain("TodoV6QuickAddActivity::class.java");
  for (const locale of ["values", "values-zh"]) {
    expect(read(`android-widget/res/${locale}/widget_strings.xml`)).toContain('name="widget_add_title"');
  }
});
