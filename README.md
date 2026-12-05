# Fate/Grand Order · 人理重燃

非官方、非商业的单机同人网页游戏，基于原生 HTML / CSS / ES Modules 构建，无需打包即可运行。

- **在线游玩**：<https://klarkxy.github.io/fake-grand-order/>

## 核心特性

- 收录 8 位从者、冬木五节主线关卡与免费试炼关卡。
- 完整指令卡战斗循环，支持技能释放、宝具演出、从者召唤与强化养成。
- 纯前端静态部署，进度保存在当前浏览器本地存储，支持在游戏设置中导出与导入 JSON 存档。

## 本地运行

项目使用原生 ES Modules，直接启动任意静态文件服务器即可：

```bash
python3 -m http.server 8080
```

随后在浏览器访问 `http://localhost:8080`。

## 项目结构

- `index.html` — 页面入口
- `app.js` — 界面交互、存档导入导出与音频/特效调度
- `engine.js` — 指令卡战斗与数值结算引擎
- `data.js` — 从者、技能、关卡与卡池数据
- `styles.css` — 界面样式与动画
- `assets/` — 立绘、卡面、音频、字体及 [`assets/sources.json`](assets/sources.json)
- `scripts/verify-static.mjs` — 静态入口与素材清单完整性检查脚本（`node scripts/verify-static.mjs`）

## 许可与素材

项目原创代码及作者拥有权利的原创文字采用 [SATA 2.1](LICENSE)。具体权利范围、原作素材来源与第三方字体许可见 [NOTICE.md](NOTICE.md) 和 [逐项素材来源](assets/sources.json)。

Fate/Grand Order 角色及原作美术版权归 TYPE-MOON / FGO PROJECT；本项目与官方无关联。

如果玩得开心，欢迎给这个仓库点个 Star。Star 和致谢都是自愿的，不是使用或修改代码的条件。
