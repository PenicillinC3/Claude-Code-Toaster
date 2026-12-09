#!/usr/bin/env node
/*
 * Claude Code Toaster —— Skill 版打包脚本（零依赖）
 *
 *   npm run skill:package          # 生成 release/claudecode-toaster-skill-v<版本>/
 *
 * 产物是一个标准的个人 Skill 目录，直接复制到 ~/.claude/skills/Claude-Code-Toaster/ 即可使用：
 *
 *   <product>/SKILL.md        frontmatter（含 hooks，路径用 ${CLAUDE_PLUGIN_ROOT}，
 *                             对个人 Skill 会解析为 Skill 目录本身）
 *   <product>/dist/index.js   编译产物（命令行 + 钩子入口）
 *   <product>/dist/sounds/…   内置预设音效
 *
 * 只打包运行必需的文件：不含 src/、node_modules/、assets/ 源音效与任何本地配置。
 * 产物目录已加入 .gitignore（release/）。
 */

import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const OUT_DIR = join(ROOT, 'release');
// 固定目录名（版本写在 VERSION.json 里）：Windows 上如果某个终端 / 进程正停在
// 上一版目录里，删除整个带版本号的目录会 EPERM；固定目录只需清空内容即可。
const OUT = join(OUT_DIR, 'claudecode-toaster-skill');

function die(msg) {
  console.error(`[toaster:skill] ${msg}`);
  process.exit(1);
}

if (!existsSync(join(ROOT, 'skill', 'SKILL.md'))) die('缺少 skill/SKILL.md');
if (!existsSync(join(ROOT, 'dist', 'index.js'))) {
  die('缺少 dist/index.js —— 请先执行 npm run build（安装时不会现场编译）');
}
if (!existsSync(join(ROOT, 'dist', 'sounds'))) die('缺少 dist/sounds —— 请先执行 npm run build');

// 清空旧产物：逐个删除子项，保留目录本身（见上方注释）
mkdirSync(OUT, { recursive: true });
for (const entry of readdirSync(OUT)) {
  rmSync(join(OUT, entry), { recursive: true, force: true });
}

// SKILL.md：去掉为插件版准备的 name 字段之外的内容原样保留；
// 个人 Skill 以目录名作为调用名，因此这里不需要改写。
cpSync(join(ROOT, 'skill', 'SKILL.md'), join(OUT, 'SKILL.md'));
cpSync(join(ROOT, 'dist', 'index.js'), join(OUT, 'dist', 'index.js'));
cpSync(join(ROOT, 'dist', 'sounds'), join(OUT, 'dist', 'sounds'), { recursive: true });

// 版本戳：方便用户 / 排障时确认装的是哪一版
const marker = {
  name: 'claudecode-toaster-skill',
  version: pkg.version,
  builtFor: 'Claude Code personal skill (~/.claude/skills/Claude-Code-Toaster)',
  author: 'PenicillinC3 <2131873223@qq.com>',
  repository: 'https://github.com/PenicillinC3/Claude-Code-Toaster',
};
writeFileSync(join(OUT, 'VERSION.json'), JSON.stringify(marker, null, 2) + '\n', 'utf8');

console.log(`[toaster:skill] built ${OUT} (v${pkg.version})`);
