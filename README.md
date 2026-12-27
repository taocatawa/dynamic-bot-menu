# 动态 Bot 菜单

在原有动态 Bot 上改进的液态玻璃扇形快捷菜单：长按头像展开、拖动选择、松开执行。标签会避开头像、按钮、屏幕边缘和彼此，空间不够时改成列表。

头像仍然使用 [@bot-avatar/core](https://www.npmjs.com/package/@bot-avatar/core) 和 `public/avatar` 里的素材，不是另画的脸。

## 本地运行

需要 Node.js 20.19+ 或 22.12+。

```sh
npm install
npm run dev
```

打开终端显示的本地地址。生产构建使用 `npm run build`。

## 使用

- 手机：长按右下角 Bot 约 480 毫秒，拖到菜单项后松开。
- 鼠标：按住或右键 Bot 展开；点按只会提示长按，不会直接打开。
- 键盘：聚焦 Bot 后按 Enter 或空格展开，方向键选择，Enter 执行，Esc 关闭。
- 「搜索项目」可搜索本页示例句子。「AI 搜索本页」只演示入口，真正的搜索要放在网站自己的服务端，不要把密钥写进前端。
- 「复制链接」写入剪贴板，「回到顶部」只滚动页面。
- 面板可以切换标签显示、展开半径和夜景。

菜单表面是 `src/RadialMenu.tsx`，手势和键盘是 `src/useRadialMenu.ts`，位置和避让是 `src/geometry.ts`，样式是 `src/styles.css`。`src/main.tsx` 是示例页面，动作和图标都可以换成自己的。

## 致谢

- 动态头像使用 [Jaciezyt/bot-avatar](https://github.com/Jaciezyt/bot-avatar)，许可证见 `third-party/bot-avatar-LICENSE.txt`。
- 扇形手势设计参考 [MaterialGlass 的 GlassRadialMenu](https://github.com/Rahkeen/MaterialGlass)，相关许可见 `third-party/materialglass-LICENSE.txt`；本项目未打包其 Android Compose 源码。

本仓库公开供查看。第三方素材和依赖按各自许可使用。项目自身的再分发许可尚未单独声明。
