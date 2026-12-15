# Web game integration

Each Pacman edition uses its folder name under `games/` as its game and study ID. The three web editions keep distinct build and catalog IDs while sharing a simulation. Import shared code from `shared/pacman/` and keep dependencies in the root package. Change the build version when simulation or input semantics change. Game-specific event selectors belong in `telemetry/`. Use `analysis/hed/` for any offline mapping. Pacman keeps the shared [marker rules](../shared/pacman/telemetry/markers.json) beside its simulation.

The game owns the menu, visual style, controls, start and stop boundaries. [PsyWeb](https://github.com/psygames-lab/psyweb) owns the Study Tools panel, catalog checks, browser session, device protocol, history and replay clock. A game can supply its own controls through the same controller. Follow the [PsySpec checklist](https://github.com/psygames-lab/psyspec/blob/main/STUDY_TOOLS.md#new-game-checklist).

1. Advance the model in fixed steps. Report gameplay transitions once and pass both ordered actions and resulting JSON state to the SDK. Keep visual effects independent. Never capture form input.
2. Let Play work without a network service. Wait for any requested outputs before accepting measured actions. Keep Cancel and Stop accessible. Browser device sessions connect to a running PsyBridge with the correct allowed origin.
3. Document one repeatable input sequence and one interruption case, with outcomes for each edition. Export a manifest, raw event log and effective marker catalog. Preserve any device receipts and clock pairs separately. Keep participant files, keys and local builds out of source control.

## 中文接入约定


每款游戏在自己的目录说明启动方法、浏览器要求、SDK 版本、资源许可和数据导出方式。提供最短的可重现任务、预期事件顺序和一次中断测试。纯行为模式需能独立运行。

新增游戏时，请按 [Study Tools 设计指南](https://github.com/psygames-lab/psyspec/blob/main/STUDY_TOOLS.md) 把[接入与验收清单](https://github.com/psygames-lab/psyspec/blob/main/STUDY_TOOLS.md#new-game-checklist)填入游戏 README。保留游戏自己的界面，在一级菜单提供 Study Tools。浏览器端使用已授权的本机服务或配套启动器，说明会话导出、取消准备和设备断开后的处理方式。

有研究码表时将其放在 `telemetry/`，离线映射放在 `analysis/hed/`。设备实验另行记录配对、时钟与回执验证结果。本地采集文件与设备凭据不随游戏发布。
