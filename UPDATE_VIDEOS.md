# How to Update YouTube Videos

The website shows your 3 latest YouTube videos as click-to-play cards (thumbnail loads instantly; the YouTube player is only embedded when a visitor clicks play).

## Quick Steps

1. **Get the Video ID** from your new YouTube video URL
   - URL format: `https://www.youtube.com/watch?v=VIDEO_ID_HERE`
   - Example: `https://www.youtube.com/watch?v=y2eq3_lmqlw` → Video ID is `y2eq3_lmqlw`
   - Or list the newest uploads straight from the channel feed:
     ```bash
     curl -s "https://www.youtube.com/feeds/videos.xml?channel_id=UCprtwWNkaWcAxcBV44lPHzQ" \
       | grep -oE '<yt:videoId>[^<]+|<title>[^<]+' | paste - - | head -20
     ```

2. **Edit `index.html`**
   - Find the videos section (search for `TO UPDATE VIDEOS`)
   - There are three `<article class="video-card">` blocks. The first (newest) also has the class `featured`, which makes it full width.
   - To add a new video: copy the first card and paste it at the top of the grid, remove `featured` from the card that is now second, and delete the last (oldest) card.
   - In the new card, replace the video ID in **three** places:
     - `data-id="VIDEO_ID"` on the `<button class="video-frame">`
     - both thumbnail URLs: `https://i.ytimg.com/vi/VIDEO_ID/maxresdefault.jpg` and `.../VIDEO_ID/hqdefault.jpg`
   - Update the `aria-label` on the button, the English `<h3>` title, the Persian title in `<p class="video-fa">`, and the `Ep. NN · Month YYYY` line in `<p class="video-meta">`.
   - Bump the episode count in the "All NN episodes" link next to the "Latest videos" heading.

3. **Commit and Push**
   ```bash
   git add index.html
   git commit -m "Update YouTube videos"
   git push
   ```

4. **Wait 1-2 minutes** for GitHub Pages to rebuild.

## Example card

```html
<article class="video-card featured">
  <button class="video-frame" data-id="CGhb-luAIIY" aria-label="Play video: 53. How Claude Code Works">
    <img src="https://i.ytimg.com/vi/CGhb-luAIIY/maxresdefault.jpg"
         onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/CGhb-luAIIY/hqdefault.jpg'"
         alt="" loading="lazy">
    <span class="play-badge" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>
  </button>
  <div class="video-body">
    <h3>How Claude Code Works</h3>
    <p class="video-fa" lang="fa" dir="rtl">کلاد کد چطور کار می‌کنه</p>
    <p class="video-meta">Ep. 53 · November 2026</p>
  </div>
</article>
```

The podcast section (`id="podcasts"`) is a plain list of links; add a `<li>` there for new appearances.

Tip: you can get a video's exact title with
`curl "https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=VIDEO_ID&format=json"`
