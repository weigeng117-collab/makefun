# 12 月 6 日魔方赛交接

- 赛题为 `rubiks-cube-solver-01-run-20261206`。北京时间 2026-12-06 08:00 开赛，**12 月 8 日 08:00 截止**（2026-12-08 00:00 UTC）。免费，奖池 150 USDC，首奖 30 USDC，前 50 名有奖。开发笔录可选。[赛题](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206) · [官方要求](https://make.fun/api/competitions/rubiks-cube-solver-01-run-20261206/requirements)
- 可复现源码提交为 `cef093fc140bfd5a685db5a91321a253b0853d4a`，文件位于 `rubiks-20261206/`。运行 `node rubiks-20261206/pack.mjs --compact` 生成根目录入口 `main.ts`。提交快照还需 `LICENSE` 和 `NOTICE`。求解器采用 MIT 版 min2phase.js，新增固定工作量预算、多方向搜索和解法校验。紧凑版打包时通过 npm 使用固定版本 esbuild 0.25.12。入口包含全部模块，运行时只依赖 Node 内置模块。
- 官方运行时为 Node 22.23.4、单核、512 MB、无网络，整个 10 题限 60 秒并执行两次。参赛快照上限 1 MiB。须在开赛后新开参赛会话并建立合规仓库。现有协作仓库创建早于开赛。

## 验证

- 官方 Docker 练习集为 **787,974 分**，10 题全部复原，高于同题官方 `two-phase 1.0.0` 的 **585,405 分**，也高于上一轮 PR #3 的求解器在本轮同题上的本地 **739,670 分**。官方两次运行用时 **25.284、28.844 秒**，输出字节一致。官方预检 **5 项通过、0 失败**，仓库与账户归属仍由平台在提交时核对。
- 另用官方生成器和评分器验证三套固定种子，全部 **30/30** 复原，得 **818,300、807,901、810,920** 分。紧凑版和上一版在第三套的十份输出逐字节一致。六项 Node 测试通过。12 月 7 日核查时练习榜第 50 名为 838,982 分。决赛使用新题，奖项取决于决赛分数和名次。[练习榜](https://make.fun/api/competitions/rubiks-cube-solver-01-run-20261206/leaderboard?phase=dev&limit=100)
- 紧凑入口为 12,215 字节，测试快照合计 15,999 字节。计分大小从 20,921 降到 14,947 字节。源码包的锚点及 `init` 生成的许可会影响实际计分大小。
- 压缩入口 SHA-256 为 `f4288b2b7cad1d3e8f468f5e6dffba6e6b128902cebcc922ddceba3ac2dd7730`。本地官方评测结果 SHA-256 为 `e5d2fd0d8751156aca04003e903b24b694f9e3811121b4367c9af2204e2c1b13`，评测器宿主版本可改变结果摘要。

## Muse 审核后提交源码包

在开赛后启动的参赛会话运行。下面变量均为绝对路径。`KIT` 是 [官方工具包](https://make.fun/c/rubiks-cube-solver-01-run-20261206/kit) 解包后含 `kit.json` 的目录。`ENTRY` 指向尚未创建的本地参赛目录。`KEYPAIR` 是已关联 make.fun 的钱包文件，保存在仓库之外。

```bash
set -e
SLUG=rubiks-cube-solver-01-run-20261206
SOURCE=cef093fc140bfd5a685db5a91321a253b0853d4a
KIT=/path/to/rubiks-cube-solver-01-run-20261206-kit
COLLAB=/path/to/makefun
ENTRY=/path/to/new-rubiks-entry
KEYPAIR=/private/path/to/linked-wallet.json

git -C "$COLLAB" fetch origin codex/rubiks-20261206
PACK_DIR=$(mktemp -d)
git -C "$COLLAB" archive "$SOURCE" rubiks-20261206 | tar -x -C "$PACK_DIR"
node --test "$PACK_DIR/rubiks-20261206/test/solver.test.mjs"

mkdir "$ENTRY"
(
  cd "$ENTRY"
  node "$KIT/cli/makefun.mjs" init --competition "$SLUG" --license MIT --keypair "$KEYPAIR"
)
cp "$KIT/starter/main.ts" "$ENTRY/main.ts"
node "$PACK_DIR/rubiks-20261206/pack.mjs" --compact > "$ENTRY/main.ts"
cp "$PACK_DIR/rubiks-20261206/NOTICE" "$ENTRY/NOTICE"
git -C "$ENTRY" add main.ts NOTICE
git -C "$ENTRY" commit -m "Enter deterministic cube solver"
COMMIT=$(git -C "$ENTRY" rev-parse HEAD)

node "$KIT/cli/makefun.mjs" check --kit "$KIT" --repo "$ENTRY"
node "$KIT/cli/makefun.mjs" grade-local --kit "$KIT" --bot "$ENTRY" --driver docker

node "$KIT/cli/makefun.mjs" submit --competition "$SLUG" --source "$ENTRY" \
  --commit "$COMMIT" --title "Deterministic multi-view cube solver" --keypair "$KEYPAIR"
```

打包环境使用 Node 22.23.4 和 npm。若无法获取固定版本 esbuild，去掉 `--compact` 可生成已验证的 18,189 字节入口，练习分同为 787,974。`init` 在空目录建立含 drand 锚点的根提交并生成 MIT 许可。保留该历史。`submit --source` 将选定 commit 打成 Git 源码包并用钱包签名。提交后用 `node "$KIT/cli/makefun.mjs" status --submission <id>` 核对接收及平台评分。本轮采用 `Force_Last`，再次提交前先核对账户已有记录。

走 GitHub 路线时，使用开赛后创建的公开仓库，在根目录提交压缩后的 `main.ts`、原样的 `LICENSE` 和 `NOTICE`。About 的主页应指向赛题，主题含 `makefun`。如果所有者与 make.fun 关联的 GitHub 登录名不同，按官方要求添加 `.makefun/owner.json`。提交命令使用该仓库的 `--repo-url` 和完整 commit SHA。[GitHub 入口及格式](https://make.fun/api/competitions/rubiks-cube-solver-01-run-20261206/requirements)
