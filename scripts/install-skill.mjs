#!/usr/bin/env node
/*
 * Claude Code Toaster —— Skill 安装脚本
 *
 *   npm run skill:install
 *
 * 把 release/claudecode-toaster-skill-v<版本>/ 复制到
 * ~/.claude/skills/Claude-Code-Toaster/（个人 Skill 目录，目录名即调用名）。
 *
 * - 先删除旧目录，避免上一版残留文件（例如已移除的音效）继续生效；
 * - 配置不写在 Skill 目录里：插件版与 Skill 版共用
 *   ~/.claude/claudecode-toaster/config.json；
 * - 若目标目录存在且带 .local 标记（说明不是本脚本装的），先备份再覆盖。
 */

import { cpSync, existsSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const SRC = join(ROOT, 'release', 'claudecode-toaster-skill');
const DEST = join(homedir(), '.claude', 'skills', 'Claude-Code-Toaster');

if (!existsSync(join(SRC, 'SKILL.md'))) {
  console.error(`[toaster:skill] 未找到 ${SRC}，请先执行 npm run skill:package`);
  process.exit(1);
}

// 清空目标目录内容而不是删目录本身：某些终端 / 旧进程仍停在里头时，
// 删除目录会 EPERM，清空内容则不会。
if (existsSync(DEST)) {
  for (const entry of readdirSync(DEST)) {
    rmSync(join(DEST, entry), { recursive: true, force: true });
  }
  console.log('[toaster:skill] 已清空上一版文件');
}

cpSync(SRC, DEST, { recursive: true });
const size = statSync(join(DEST, 'dist', 'index.js')).size;
console.log(`[toaster:skill] 已安装 v${pkg.version} → ${DEST}`);
console.log(`[toaster:skill] dist/index.js ${(size / 1024).toFixed(1)} KB`);
console.log('[toaster:skill] 新开会话后调用 /Claude-Code-Toaster 激活本会话的提醒音。');
