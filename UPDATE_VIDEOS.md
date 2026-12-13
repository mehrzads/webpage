# Updating the videos on mehrzad.ai

The homepage lists the three most recent numbered episodes. Skip Shorts when checking [the channel](https://www.youtube.com/@mehrzad.samadi/videos). To see titles, dates, and IDs in the public feed, run

```sh
curl -fsSL 'https://www.youtube.com/feeds/videos.xml?channel_id=UCprtwWNkaWcAxcBV44lPHzQ' \
  | grep -E '<yt:videoId>|<title>|<published>'
```

1. Find `TO UPDATE VIDEOS` in `index.html`. Copy the first `<article class="video-card">` above itself and delete the oldest article.
2. In the new article, replace the video ID in the YouTube link and the thumbnail URL.
3. Update the accessible play label, episode number, month, and English and Persian titles. Change the count in the “All … episodes” link above the grid.
4. Preview the homepage. Check that the thumbnail loads and that clicking the card opens the correct episode. The player and fallback thumbnail use the ID from the link.

```sh
git add index.html
git commit -m "Update YouTube videos"
git push
```

GitHub Pages rebuilds on push. Guest appearances are separate links in the `#podcasts` list.
