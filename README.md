![FloraScape · 植物图鉴与花境设计，松果菊封面](docs/preview/cover.png)

# FloraScape

从一株植物的识别、花期和养护查起，把选中的材料放进按实际尺寸绘制的花境，最后导出种植平面、花期表和苗木表。

**v1.6.0**　·　中文界面　·　桌面浏览器离线使用　·　无需安装依赖

FloraScape is an offline plant guide and flower border planner. Extract the full archive and open `index.html` in a desktop browser. The interface is in Chinese.

[图文导览](docs/TOUR.md) · [数据范围](docs/DATA.md) · [版本说明](RELEASE_NOTES.md) · [照片与展示图署名](docs/CREDITS.md)

## 开始使用

1. 下载完整项目 ZIP。使用发行附件时选择 `FloraScape-v1.6.0.zip`。解压到本地文件夹，保留其中的子目录。
2. 双击 **`index.html`** 打开植物图鉴。想直接布置花境，可打开 **`design.html`**。仓库中的 HTML 源码预览无法代替本地运行。
3. 设计完成后点击 **保存方案**，把 JSON 文件保存在项目目录外。换浏览器、移动文件夹或升级前请先导出，之后在新版本中导入。

## 从图鉴到种植图

| 想解决的问题 | 可以这样试 |
| --- | --- |
| 怎么区分相近植物？ | 搜索中文名、学名或编号，打开形态识别和生态习性。最多选 3 项，切换到只看差异。 |
| 北京什么时候见花？ | 查「迎春花」的花期观赏，点 3 月查看平均始花日期。查「桔梗」的 7 月，比较单次见花记录。 |
| 这个月先查什么？ | 打开「松果菊」的养护日历，选 7 月，结合现场条件查看巡查与后续行动。 |
| 同一种苗木有两种冠幅怎么办？ | 打开「夏日花径」，从植物配置进入规格，另建规格或单独修改一株，再核对苗木表中的图号。 |

![图鉴首页展示松果菊、糯米条、大花六道木和元宝槭](docs/preview/atlas.png)

*图鉴照片按单图许可使用，见[展示图来源与裁切说明](docs/CREDITS.md)。*

### 同一花境，两种读图方式

| 种植平面 · 查看单株位置 | 泡泡图 · 查看相邻同种组团 |
| --- | --- |
| [![夏日花径种植平面](docs/preview/plan.png)](docs/preview/plan.png) | [![夏日花径泡泡图](docs/preview/bubble.png)](docs/preview/bubble.png) |

点击图片可查看大图。两张图均由示例方案直接导出。用「成果与导出」可取得两张表、两类平面和花月、配色、株高、层次分析图。

## 读懂资料的范围

- **310 项材料**对应 297 个分类键，含基础类群和园艺类型。305 项有活株参考图，5 项仅有馆藏标本。种级或同属照片不能证明商品品种。
- **47 项有北京日期依据**。多年平均始花日和单次见花日只能定位到时间点。英国与爱尔兰的参考月份、方案预期月份分别展示。空白不代表不开花。
- **3,720 条材料月记录**用于安排巡查。70 项专项风险资料不全。使用前需核实实物、场地和当地管理要求。请勿据此采食、施药或直接下单。

[资料与缺口](docs/DATA.md) · [分类索引](data/taxa.csv) · [中文名称依据](data/names.csv) · [补充字段](data/evidence.csv) · [逐图清单](data/photos.csv)

## 许可与参与

项目自有代码和原创内容适用 [MIT](LICENSE)。数据与图像分项授权，请保留 [第三方声明](THIRD_PARTY_NOTICES.md)、来源表和[展示图署名](docs/CREDITS.md)。引用软件请见 [CITATION.cff](CITATION.cff)，另行引用所用数据集和图像。

[贡献与纠错](CONTRIBUTING.md) · [安全与权利反馈](SECURITY.md) · [版本记录](CHANGELOG.md) · [离线核验方法](docs/VERIFY.md)
