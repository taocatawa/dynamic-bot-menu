# 动态 Bot 菜单

一个基于 React 的 Bot 扇形快捷菜单：长按头像展开、拖动选择、松开执行。菜单组件与桃绿个人主页的菜单组件共用同一份源码，站点可自行配置动作，不需要把项目卡片塞进菜单。

## 本地运行

需要 Node.js 20.19+ 或 22.12+。在项目目录运行：

```sh
npm install
npm run dev
```

打开终端显示的本地地址；生产构建使用 `npm run build`。

## 使用

- 手机：长按 Bot 约 480 毫秒，拖到菜单项后松开。
- 鼠标：按住或右键 Bot 展开菜单；选择菜单项执行。
- 键盘：聚焦 Bot 后按 Enter 或空格展开，方向键选择，Enter 执行，Esc 关闭。
- 示例中的「搜索项目」可搜索示例文字；「AI 搜索本页」展示接入提示。AI 功能需要网站自行实现服务端接口并在自己的回调中调用，不要把 API 密钥放进前端。

菜单表面为 `src/CanonicalRadialMenu.tsx`，长按和键盘交互为 `src/useCanonicalRadialMenu.ts`，样式为 `src/canonical-radial-menu.css`。`src/main.tsx` 展示如何传入动作和管理开关；示例动作可替换，菜单项图标也可通过 `icon` 属性提供。

## 致谢

- 动态头像使用 [Jaciezyt/bot-avatar](https://github.com/Jaciezyt/bot-avatar)，许可证见 `third-party/bot-avatar-LICENSE.txt`。
- 扇形手势设计参考 [MaterialGlass 的 GlassRadialMenu](https://github.com/Rahkeen/MaterialGlass)，相关许可见 `third-party/materialglass-LICENSE.txt`；本项目未打包其 Android Compose 源码。

本仓库公开供查看；第三方素材和依赖按各自许可使用。项目自身的再分发许可尚未单独声明。
