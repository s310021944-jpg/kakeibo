# 読み取りサーバー（写真・スクショから取り込む用）

アプリから送られた画像を、Claudeに読ませて「日付・店名・金額」を返す小さなサーバーです。
AnthropicのAPIキーは、アプリではなくここにだけ置きます。

## 用意するもの
- Anthropic Console（console.anthropic.com）のAPIキー。Claudeの月額プランとは別の、使った分だけ払う契約です。
  登録後、Settings → Limits で**月の上限額**を決めておくと安心です。
- Cloudflareの無料アカウント（dash.cloudflare.com）
- パソコンにNode.js（nodejs.org の推奨版）

## 手順（パソコンのターミナルで）
1. このフォルダ（kakeibo-server）に移動する
2. `npx wrangler login`  → ブラウザでCloudflareにログイン
3. `npx wrangler deploy`  → 完了すると `https://kakeibo-reader.＜あなたの名前＞.workers.dev` が表示される（これがサーバーのURL）
4. `npx wrangler secret put ANTHROPIC_API_KEY`  → APIキーを貼り付け
5. `npx wrangler secret put APP_TOKEN`  → 自分で決めた合言葉（20文字以上のランダムな文字列）を貼り付け
6. `npx wrangler secret put ALLOW_ORIGIN`  → アプリを置くURL（例 `https://＜ユーザー名＞.github.io`。末尾の `/` と、その後ろのパスは付けない）

## アプリ側
アプリの「取り込み」→ 下の「読み取りサーバーの設定」に、3のURLと5の合言葉を入れ、「接続を確かめる」を押します。
「接続できました」と出れば完了です。この設定はその端末の中にだけ保存され、バックアップには入りません。

## 注意
- 合言葉を知っている人は誰でも、あなたのAPIキーの分で読み取りを使えます。人に教えない・公開しないでください。
- 画像は読み取りのときだけサーバーを通り、保存しません（このコードに保存処理はありません）。
- 読み取りの精度は、実際のレシートで試して確かめてください。必ず確認画面で直してから登録する作りです。


## 無料で使うには（APIキーなし）
予定のURL読み込み（無料）は、Cloudflareの無料アカウントだけで動きます。**手順4の ANTHROPIC_API_KEY は入れなくて大丈夫**です（手順3の deploy、手順5の APP_TOKEN、手順6の ALLOW_ORIGIN だけ）。
この場合、レシートの写真読み取りと、AIによる予定の読み取りは使えません（使うとエラーになるだけで、課金はされません）。
