# Putting Zoo Garden in a store

For the owner. What is ready, what you do yourself, and what should change first. Store rules read on 2026-12-28; check the linked pages again on the day.

## itch.io (ready)

`npm run build:itch` writes `zoo-garden-itch.zip` (450 files, 6.3 MB). It was played inside another site's frame at PC and phone size: every file loads, saves stay after a reload, and the game plays on (without saving) where a browser forbids storage in frames.

1. Create a new project. Kind of project: **HTML**. Upload the zip and tick "This file will be played in the browser".
2. Embed options: "Click to launch in fullscreen", or "Embed in page" with 1280 x 720 and the fullscreen button. Tick **Mobile friendly**.
3. Price: an HTML game can only [ask for donations](https://itch.io/docs/creators/html5). Free with "No payments" or "Donate" both work.
4. Pictures: cover `promo/store/cover.jpg` (the [advised shape](https://itch.io/docs/creators/getting-started) is 630 x 500), then 3 to 5 of the others. `node promo/store-pictures.mjs` takes them again.
5. Keep it as a draft and try it from the draft page on a real phone. Then publish.

Saves belong to the page they were made on: a player's garden on github.io does not appear on itch.io.

## Google Play (not ready)

| What Google asks | Where we are |
|---|---|
| A new personal account needs a [closed test with 12 people for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) before it may publish | You need to find the 12 people. itch.io players are a good place to ask |
| New apps must [target Android 16 (API 36)](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en) | A setting of the package below |
| An Android package | The site can be wrapped as a [Trusted Web Activity](https://developer.chrome.com/docs/android/trusted-web-activity) with Google's tool Bubblewrap. It is the same game, full screen, and updates with the site. It needs a small proof file on the domain, `/.well-known/assetlinks.json`, in the hub repository |
| [Target age](https://support.google.com/googleplay/android-developer/answer/9867159). A game that looks made for children must follow the Families rules | The solo edition has no advertising, no purchases, no accounts and no chat, which makes this easy. The online edition has chat and accounts, which makes it hard: leave it out of the first release |
| Icon 512 x 512, [banner 1024 x 500](https://support.google.com/googleplay/android-developer/answer/9866151), phone screenshots, a privacy page | Icon and banner exist (`public/icon-512.png`, `promo/store/banner.jpg`). Screenshots in phone shape and the privacy page are still to make |

## Playing together

The solo edition is what a store gets first. Playing together works in the code but needs a server that runs all day ([go-online.md](go-online.md)), somebody who answers reports about the chat, and enough players at the same time that nobody meets an empty world. A story that one person finishes and tells a friend about does not need any of that. Decide after the first weeks on itch.io.

## Text for the page

**Short:** Somebody stole a sleeping giant's night-light. Grow a garden, calm the creatures, follow the small sooty footprints.

> In the village stands an old stone hand, and in it burns a small warm light. Last night somebody took it. The footprints are tiny, and very sooty.
>
> Grow a garden, cook soup, and bring your lost friends home. The big creatures are not mean, they are only cold: calm them, and their land gets its colours back. Then fly on, through a world of toys, a world of sweets, a frozen window, an ocean with a very large duck. An old keeper has been there before you and left a torn book behind.
>
> - A story with a beginning and an end, through nine worlds
> - Plant, cook, fish, build, and own a piece of land with a tree that grows with you
> - 60 kinds of creatures that really walk, and guardians you can make peace with
> - English and Vietnamese. PC and phone. Nothing to buy, no advertising

**Tiếng Việt, ngắn:** Ai đó đã lấy trộm chiếc đèn ngủ của một người khổng lồ. Hãy trồng vườn, dỗ dành muông thú và lần theo những dấu chân muội than bé xíu.

> Giữa làng có một bàn tay đá cổ, trong lòng bàn tay cháy một đốm lửa nhỏ ấm áp. Đêm qua, ai đó đã mang nó đi. Dấu chân bé tí, và đầy muội than.
>
> Hãy trồng vườn, nấu súp và đưa những người bạn đi lạc về nhà. Những con thú to lớn không hề ác, chúng chỉ lạnh thôi: dỗ được chúng, vùng đất sẽ có lại màu sắc. Rồi bay tiếp, qua thế giới đồ chơi, thế giới kẹo ngọt, một ô cửa sổ đóng băng, một đại dương có chú vịt rất to. Người giữ lửa xưa đã đi qua đó và để lại một cuốn sổ rách.
>
> - Câu chuyện có mở đầu và kết thúc, đi qua chín thế giới
> - Trồng trọt, nấu ăn, câu cá, xây dựng, và có mảnh đất riêng với cái cây lớn lên cùng bạn
> - 60 loài thú biết đi thật sự, và những kẻ canh giữ mà bạn có thể làm hòa
> - Tiếng Anh và tiếng Việt. Máy tính và điện thoại. Không bán gì, không quảng cáo
