# iOS 软件源维护手册

用户安装步骤见[中文](ios-sideload.zh-CN.md)和[英文](ios-sideload.md)。以下命令只在目标仓库 lei-ctyh/MacroHardTodo 使用。运行公开工作流会把测试包提供给任意访客。仅在确定要对外分发时操作。

## 选择入口

| 需求 | 在 Actions 中操作 | 结果 |
| --- | --- | --- |
| 只为自己打包 | Mobile Release，platform 选 ios | 下载独立 IPA，手动签名。不会改软件源，公开仓库产物不保证私密 |
| 让所有 Beta 订阅者收到更新 | 发布 iOS Beta（公开），从 master 运行 | 构建一个独立短版本，检查后随 Pages 公开，保留最近两次成功的快速测试包 |
| 常规预发布或正式版 | 沿用[发版规范](../.trellis/spec/guides/release-and-hotfix-guide.md) | 审核并公开草稿后，编号 Beta 进入测试源，正式版进入正式源。每个渠道展示最近两个有效 Release，旧版本仍可从 GitHub 下载 |

对应的手动命令分别为 `gh workflow run mobile-release.yml --ref master -f platform=ios` 和 `gh workflow run ios-beta.yml --ref master`。无需为测试提交版本变更。只推送代码不会分发新的测试包。签名、安装、续签始终在用户端进行。

公开 Release 后，`pages-on-release.yml` 从 `master` 触发 `pages.yml`。前者成功表示已发起部署，实际部署和公开文件校验结果请查看 **Deploy Landing Page**。保留 `github-pages` 环境仅允许 `master` 部署的规则。

## 预览与首次启用

1. 在 Windows 仓库根目录用 Volta Node 和 uv 运行检查。CI 使用 Node 20 和 Python 3。输出目录必须为空，重复预览时换新目录。首次上线前用下列命令获取公开资产并校验。不要向仓库提交生成的 IPA。
2. 在独立的 HTTPS 预览站按下文的真机清单验证两款工具。预览时确保软件源、按钮、二维码和测试包指向预览站。切勿把测试数据写入正式站点。
3. 合并到 master 后，第一次没有历史清单，自动部署将停止，保留原站点。确认线上尚无三个源文件，运行一次 `gh workflow run pages.yml --ref master -f bootstrap=true`。已有历史时此命令会拒绝覆盖。后续普通重建不传 bootstrap。
4. 首次启用后，使用普通生成命令重建测试目录，比较新旧版本。检查站点根路径、图标、Demo、两个二维码和公开下载。在全部验收完成前，不向用户声称两款工具已经通过真机测试。

```bash
gh release list --repo lei-ctyh/MacroHardTodo --limit 10
gh release view --repo lei-ctyh/MacroHardTodo --json tagName,isDraft,isPrerelease,assets
node node_modules/vitest/vitest.mjs run tests/ios-source.test.ts tests/ios-ipa.test.ts tests/ios-workflow.test.ts tests/website-ios.test.ts
node scripts/generate-ios-source.mjs generate --bootstrap --output-dir .test-artifacts/ios-first/ios
```

## 真机清单

1. 准备没有真实任务的设备环境，在 SideStore 和 AltStore Classic 中分别走一遍。记录工具版本、系统版本、时间和错误提示，截图前遮挡账号、设备号和配对信息。
2. 预览源先仅保留已校验的 0.4.3-beta.1，使用固定的测试 URL。在客户端添加、检查权限、安装，断开开发服务器后打开。创建一条带备注的测试任务，暂时关闭同步。
3. 保持同一订阅 URL，将 0.4.3-beta.2 放在版本列表首位。刷新软件源并点更新，核对版本、任务和备注。不要手动导入 IPA 替代订阅升级。另用两份真实 ci 构建重复这一步，并检查只订阅正式源的设备没有收到测试包。
4. 单独验证刷新签名后到期日有变化。只有观察到后台续签成功才记录为通过。测试同一设备订阅两个源、停止订阅和正式版追上后的切换，并记录是否出现重复提示。

## 公开后检查

```bash
gh run list --workflow ios-beta.yml --limit 5
gh run list --workflow pages.yml --limit 5
gh run view RUN_ID --log-failed
node scripts/generate-ios-source.mjs generate --output-dir .test-artifacts/ios-rebuild/ios
```

将 RUN_ID 替换成 Actions 记录中的数字。核对 [正式源](https://lei-ctyh.github.io/MacroHardTodo/ios/source.json)、[Beta 源](https://lei-ctyh.github.io/MacroHardTodo/ios/beta.json)、[托管文件清单](https://lei-ctyh.github.io/MacroHardTodo/ios/beta-builds.json)。前两份文件的 apps[0].versions[0] 是当前首选版本，Beta 尚无包时 apps 为空。快速构建版本形如 0.4.3-beta.2.ci.41.1，末两段来自独立工作流的运行序号和重跑次数。重试请选择重新运行所有作业，旧运行不能抢占更新的版本。

部署后的 verify 步骤匿名下载清单、两源、IPA 和图标，核对大小与 SHA-256。需复现时从相应运行下载 Pages artifact，解开 artifact.tar，使用 `node scripts/generate-ios-source.mjs verify --output-dir <解包目录>/ios`。必须使用同一部署的文件，重新生成的清单会有不同的运行 ID。收到 HTML、旧清单或 404 时先检查 Pages 部署及缓存。在浏览器核对远端包和版本后，才排查手机的订阅地址、系统版本、账号和本地缓存。刷新签名不能替代拉取新版本。

## 故障处理

- **没有自动更新**　检查草稿是否已公开、标签是否为 vX.Y.Z 或 vX.Y.Z-beta.N、预发布标记和 SHA256SUMS.txt 是否匹配。定时任务每六小时复查。可手动运行 `gh workflow run pages.yml --ref master`，不会创建测试包。
- **发布被阻止**　新 Release 上传未完成时检查 Actions 警告。若已发布包摘要不一致或无法确认历史，保留当前站点并核实 GitHub 状态。不得修改已发布标签、伪造校验和或强制清空清单。
- **撤回有问题的版本**　在 scripts/ios-source/catalog.mjs 的 withdrawn 集合添加完整短版本，经审核后随 master 更新并重建。核对两源与清单都不再引用它。用户已安装的版本不会被远程删除，发布更高版本供用户升级。不要要求用户直接降级。
- **线上清单损坏**　先排除缓存。用最近一次成功运行的 Pages artifact 在隔离目录恢复并逐包核对。仅在取得部署授权后通过受审查的恢复部署还原完整匹配的清单、源、对应 IPA 和当前官网，并核对运行 ID。若无可信副本，停止部署并重新评估。不要以空源或历史整站覆盖现有站点。
- **容量**　构建检查整站小于 1 GB。关注 [GitHub Pages 限制](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)，下载量增加时优先使用常规 GitHub Releases。
