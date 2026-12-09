---
description: Claude Code 音效提醒（面包机）——任务成功 / 失败 / 中断、权限请求、Claude 提问时播放提示音，挂机也不怕错过。也用于控制音效：测试、开关、自定义音效文件、音量、内置预设、查看状态。会话内调用一次后，本会话的任务提醒音才生效。
disable-model-invocation: false
argument-hint: "[test [success|fail|abort|notify] | toggle | bypass-only | set <状态> <音频文件路径> | volume <状态> <0-100> | preset <simple|crisp|tech> | reset <状态|all> | status]"
allowed-tools: Bash
hooks:
  Stop:
    - hooks:
        - type: command
          command: node "${CLAUDE_PLUGIN_ROOT}/dist/index.js" hook Stop
          async: true
          timeout: 20
  StopFailure:
    - hooks:
        - type: command
          command: node "${CLAUDE_PLUGIN_ROOT}/dist/index.js" hook StopFailure
          async: true
          timeout: 20
  PostToolUseFailure:
    - hooks:
        - type: command
          command: node "${CLAUDE_PLUGIN_ROOT}/dist/index.js" hook PostToolUseFailure
          async: true
          timeout: 20
  PreToolUse:
    - matcher: AskUserQuestion
      hooks:
        - type: command
          command: node "${CLAUDE_PLUGIN_ROOT}/dist/index.js" hook PreToolUse AskUserQuestion
          async: true
          timeout: 20
  Notification:
    - matcher: permission_prompt
      hooks:
        - type: command
          command: node "${CLAUDE_PLUGIN_ROOT}/dist/index.js" hook Notification permission_prompt
          async: true
          timeout: 20
---

# Claude Code Toaster（面包机音效）

本 Skill 是 [ClaudeCodeToaster](https://github.com/PenicillinC3/Claude-Code-Toaster) 插件的
**Skill 版本**：钩子写在本文档 frontmatter 的 `hooks` 里，命令行与音效在 `dist/` 里，
配置与插件版共用同一份文件（`~/.claude/claudecode-toaster/config.json`）。

## 一、激活说明（重要）

Skill 的钩子**只在调用过一次本 Skill 之后才登记**，并在**当前会话内**持续有效；
新开会话要再调用一次（`/Claude-Code-Toaster`，或让模型调用本 Skill）才会重新生效。

已验证的行为边界：

- 调用 Skill 后的下一次工具调用起，钩子即开始触发；
- 若同时安装了 `claudecode-toaster` 插件，插件的钩子与本 Skill 的钩子**互不替代**，
  同一事件会各触发一次（3 秒防抖按「会话 + 状态」去重，两边 session 相同、状态相同，
  通常只会听到一声，但配置不同的两个副本可能各响一声）；
- Skill 钩子只在调用过它的那个会话里存在，不写任何全局注册表。

## 二、用户带参数调用时：照做，不要解释

参数为：`$ARGUMENTS`（可能为空）。把参数**原样**追加到下面这条命令末尾并立即执行，
不要改写路径、不要省略参数、不要先做其他动作；执行后把标准输出原样展示给用户，
输出为空或报错就如实说明。

```bash
node "${CLAUDE_SKILL_DIR}/dist/index.js" sound $ARGUMENTS
```

参数一览：

| 参数 | 作用 |
|---|---|
| `test [success\|fail\|abort\|notify]` | 试听音效，不给状态则依次播放四段 |
| `toggle` | 音效提醒总开关 |
| `bypass-only` | 切换「仅自动批准模式提醒」 |
| `set <状态> <音频文件路径>` | 设置自定义音效（wav / mp3 / m4a） |
| `volume <状态> <0-100>` | 设置该状态音量 |
| `preset <simple\|crisp\|tech>` | 切换内置预设音效包 |
| `reset <状态\|all>` | 恢复默认 |
| `status` | 查看当前生效配置 |

上面多数写配置的命令都支持在末尾加 `--project`，把设置写到当前项目的
`.claude/claudecode-toaster.json`；不加则写用户级（全局生效）。

## 三、用户只是要「任务完成提醒」时（无参数）

不用跑命令。确认一句「本会话的面包机提醒已生效」即可，并提醒：
- 钩子只在本会话有效，新开会话需再次调用本 Skill；
- 若同时装了 `claudecode-toaster` 插件，两边会各响一次，只保留其一。

## 四、事件与音效的对应

| 事件 | 触发时机 | 音效 |
|---|---|---|
| `Stop` | 一轮任务结束（同时解析会话记录，若本轮以工具报错收尾则改判 fail） | success |
| `StopFailure` | API 错误（限流 / 鉴权 / 计费 / 服务端 5xx） | fail |
| `PostToolUseFailure` | 工具执行中被用户中断（`is_interrupt=true`） | abort |
| `PreToolUse` / `AskUserQuestion` | Claude 用提问工具等待你选择 | notify |
| `Notification` / `permission_prompt` | Claude 被卡住等待权限批准 | notify |

同一会话同一状态 3 秒内只响一次。所有钩子都异步执行，绝不影响主任务。

## 五、排障

1. `sound status` 看配置合并结果与每个音效文件的校验状态；
2. 不响 → 先确认本会话调用过本 Skill（钩子未登记就完全不会触发）；
3. 仍不响 → 检查系统音量 / 输出设备、`maxDuration` 是否为 0、总开关是否关闭；
4. Claude Code Desktop 用户：把桌面端 Settings → Claude Code → Notification sound 设为
   **None**，否则原生通知音会与插件音效互相打断，表现为两边都不响。
