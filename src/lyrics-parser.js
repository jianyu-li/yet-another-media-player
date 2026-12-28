import { localize } from "./localize/localize.js";

/**
 * Converts regex match groups (minutes, seconds, optional fractional seconds) to seconds.
 *
 * @param {string} minutesStr
 * @param {string} secondsStr
 * @param {string | undefined} fractionsStr
 * @returns {number}
 */
function parseTimeMatch(minutesStr, secondsStr, fractionsStr) {
  const minutes = parseInt(minutesStr, 10);
  const seconds = parseInt(secondsStr, 10);
  const fractions = fractionsStr ? parseInt(fractionsStr, 10) : 0;
  const fractionModifier = fractionsStr ? 10 ** fractionsStr.length : 1000;
  return minutes * 60 + seconds + fractions / fractionModifier;
}

/**
 * Parses a standard or Enhanced LRC (LyRiCs) string into an array of timed lyric objects.
 * Supports [mm:ss.xx], [mm:ss:xx], and Enhanced LRC <mm:ss.xx> word-level timestamps.
 *
 * @param {string} lrcString - The raw LRC text.
 * @returns {import("./types.d.ts").LyricsLine[]} Array of parsed lyric lines.
 */
export function parseLrc(lrcString) {
  if (!lrcString || typeof lrcString !== "string") return [];

  const lines = lrcString.split(/\r?\n/);
  /** @type {import("./types.d.ts").LyricsLine[]} */
  const parsedLyrics = [];

  // Regex to match standard [mm:ss.xx] / [mm:ss:xx] line timestamps
  // and Enhanced LRC <mm:ss.xx> / <mm:ss:xx> inline word/syllable timestamps.
  // Strict seconds range [0-5]\d (00-59)
  const timeRegex = /\[(\d+):([0-5]\d)(?:[.:](\d{1,3}))?\]/g;
  const inlineTimeRegex = /<(\d+):([0-5]\d)(?:[.:](\d{1,3}))?>/g;

  lines.forEach((line) => {
    line = line.trim();
    if (!line) return;

    // Check if it's a metadata tag like [ti:Title] and ignore it for rendering lines
    if (
      line.match(/\[[a-zA-Z]+:[^\]]+\]/) &&
      !line.match(timeRegex) &&
      !line.match(inlineTimeRegex)
    ) {
      return;
    }

    let match;
    const text = line
      .replace(timeRegex, "")
      .replace(inlineTimeRegex, "")
      .replace(/[ \t]{2,}/g, " ")
      .trim();

    // Find all time tags in the line (some lines have multiple tags for repeated sections)
    const timeTags = [];
    timeRegex.lastIndex = 0; // Reset regex state
    while ((match = timeRegex.exec(line)) !== null) {
      timeTags.push(parseTimeMatch(match[1], match[2], match[3]));
    }

    // Fallback: if a line only contains Enhanced LRC <mm:ss.xx> inline timestamps,
    // use the first inline timestamp as the line's start time
    if (timeTags.length === 0) {
      inlineTimeRegex.lastIndex = 0;
      const inlineMatch = inlineTimeRegex.exec(line);
      if (inlineMatch !== null) {
        timeTags.push(parseTimeMatch(inlineMatch[1], inlineMatch[2], inlineMatch[3]));
      }
    }

    if (timeTags.length > 0) {
      timeTags.forEach((time) => {
        parsedLyrics.push({ time, text });
      });
    } else {
      // Fallback for non-timed lines (might be plain text lyrics)
      // Push a null time to identify it as unsynced
      parsedLyrics.push({ time: null, text });
    }
  });

  // Filter out empty text lines that are often used in LRCs to indicate silence/gap
  const validLyrics = parsedLyrics.filter((l) => l.text !== "" || l.time === null);

  // Sort by time (required because LRC can have out-of-order tags like [01:00.00][02:00.00] Chorus)
  // Non-timed lines stay at the end or maintain relative order.
  validLyrics.sort((a, b) => {
    if (a.time === null && b.time === null) return 0;
    if (a.time === null) return 1;
    if (b.time === null) return -1;
    return a.time - b.time;
  });

  // If the parsed lyrics consist solely of an instrumental indicator
  if (
    validLyrics.length === 1 &&
    /^(\[|\()?instrumental(\s+track)?(\]|\))?$/i.test(validLyrics[0].text.trim())
  ) {
    return [
      {
        time: 0,
        text: localize("lyrics.instrumental") || "Instrumental Track",
        isInstrumental: true,
      },
    ];
  }

  // Automatically insert instrumental break markers for gaps >= 10.0s in synced lyrics
  const syncedLines = validLyrics.filter((l) => l.time !== null);
  if (syncedLines.length > 0) {
    const withInstrumentals = [];
    const INSTRUMENTAL_GAP_THRESHOLD = 10.0;

    // Check intro gap (before first lyric line)
    if (syncedLines[0].time >= INSTRUMENTAL_GAP_THRESHOLD) {
      withInstrumentals.push({
        time: 0,
        text: "",
        isInstrumental: true,
      });
    }

    for (let i = 0; i < syncedLines.length; i++) {
      withInstrumentals.push(syncedLines[i]);
      if (i < syncedLines.length - 1) {
        const currentLine = syncedLines[i];
        const nextLine = syncedLines[i + 1];
        const gap = nextLine.time - currentLine.time;
        if (gap >= INSTRUMENTAL_GAP_THRESHOLD) {
          // Place the instrumental marker at ~3s after current line start (or mid-gap if shorter)
          const instrumentalTime = gap >= 6.0 ? currentLine.time + 3.0 : currentLine.time + gap / 2;
          withInstrumentals.push({
            time: instrumentalTime,
            text: "",
            isInstrumental: true,
          });
        }
      }
    }

    // Append any unsynced fallback lines that were at the end
    const unsyncedLines = validLyrics.filter((l) => l.time === null);
    return [...withInstrumentals, ...unsyncedLines];
  }

  return validLyrics;
}
