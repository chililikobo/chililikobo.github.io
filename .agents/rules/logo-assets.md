---
trigger: always_on
description: ちりり工房（chilili kobo）ブランドロゴ画像の使い分けルール
---

# ブランドロゴ画像の使い分け

サイト内でブランドロゴを表示する際は、表示サイズ・用途に応じて以下を使い分けること。

- **比較的大きく表示できる箇所**: SVG は `/img/chilili_logo.svg`、ICO は `/img/chililikobo.ico`（スリットあり・詳細版）
- **小さく表示する箇所（ヘッダー 60px、404 ページ 72px、ファビコンなど）**: SVG は `/img/chilili_logo_rough.svg`、ICO は `/img/chililikobo_rough.ico`（スリットなし・簡易版。ファビコンは `/img/chilili_logo_rough.svg` と `/img/chililikobo_rough.ico` を `sizes="any"` でフォールバック併記）
- **`apple-touch-icon` / JSON-LD `Organization.logo`**: `/img/chilili600x600.png`（PNG 推奨要件のため維持）

