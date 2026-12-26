# 离线核验

以下步骤供维护者和希望验证下载文件的用户使用。直接浏览图鉴不需要 Python 或 Node.js。

## 核对发行附件

把发行 ZIP 和同名的 .sha256 文件放在同一目录。Windows PowerShell 可运行下列命令，结果应为 True。

```powershell
$expected = (Get-Content -LiteralPath .\FloraScape-v1.6.0.zip.sha256 -Raw).Split(' ')[0]
(Get-FileHash -LiteralPath .\FloraScape-v1.6.0.zip -Algorithm SHA256).Hash -eq $expected
```

此摘要只对应维护者提供的同名附件。不同打包方式的 ZIP 即使内容一致，文件摘要也可能不同。校验能发现变化，不能证明发布者身份。

## 检查解压后的内容

在含 `index.html` 的根目录执行。第一条需 Python 3.10 或更新版本，第二条需支持当前脚本的 Node.js，均无需安装项目依赖。

```sh
python -B tools/check.py
node tools/test.cjs
```

程序依据 SHA256SUMS.txt 比对全部发行文件，忽略 .git 目录。请勿将导出或草稿放在发行目录内。缺失、新增或变化的文件都会触发失败，遇到差异请另解压到空目录重查。模型测试不代替浏览器操作。

## 体验复查

1. 断网打开图鉴，检查 310 项材料。筛选馆藏标本应有 5 项。检索 FM-R0084，打开照片、养护、依据并尝试对比。
2. 在迎春花的开花日历中核对 3 月 17 日的含义。切换养护月份，确认巡查内容可读。
3. 进入夏日花径，缩放、平移、切换泡泡图。修改一个图号的冠幅，撤销后核对圈径。
4. 保存方案 JSON 到其他目录，再导入核对。检查花期和苗木双表、图纸标题与图例。

本版已在 Windows 桌面 Edge 离线环境完成回归。对其他浏览器、移动设备与打印效果未作完整验证。
