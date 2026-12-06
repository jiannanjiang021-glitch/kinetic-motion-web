#!/usr/bin/env bash
# Convert any AI-generated MP4/MOV video into a lightweight image sequence + manifest.json
# for Apple-style Scroll-Scrubbed Canvas websites. Automatically picks WebP when libwebp
# is compiled into ffmpeg, or fast high-quality JPEG otherwise.
#
# Usage:
#   ./video_to_sequence.sh <input_video.mp4> <output_dir> [target_frames=120] [max_width=1440] [quality=80]

set -euo pipefail

INPUT="${1:?Usage: $0 <input_video> <output_dir> [target_frames] [max_width] [quality]}"
OUTDIR="${2:?Usage: $0 <input_video> <output_dir> [target_frames] [max_width] [quality]}"
TARGET_FRAMES="${3:-120}"
MAX_WIDTH="${4:-1440}"
QUALITY="${5:-80}"

mkdir -p "$OUTDIR"
rm -f "$OUTDIR"/frame_*.webp "$OUTDIR"/frame_*.jpg "$OUTDIR"/manifest.json

DURATION=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$INPUT")
FPS=$(python3 -c "d=float('$DURATION'); print(f'{max(8.0, min(60.0, float($TARGET_FRAMES)/max(0.5, d))):.4f}')")

if ffmpeg -hide_banner -encoders 2>/dev/null | grep -q "libwebp"; then
  EXT="webp"
  echo "Input: $INPUT | Duration: ${DURATION}s | Extracting WebP @ ${FPS} fps -> max ${MAX_WIDTH}px"
  ffmpeg -y -v warning -i "$INPUT" \
    -vf "fps=${FPS},scale='min(${MAX_WIDTH},iw)':-2:flags=lanczos" \
    -c:v libwebp -quality "$QUALITY" -compression_level 4 -preset picture \
    "$OUTDIR/frame_%04d.webp"
else
  EXT="jpg"
  QSCALE=$(python3 -c "q=int($QUALITY); print(max(2, min(10, round((100-q)/6.5)+2)))")
  echo "Input: $INPUT | Duration: ${DURATION}s | Extracting JPEG (q:v=${QSCALE}) @ ${FPS} fps -> max ${MAX_WIDTH}px"
  ffmpeg -y -v warning -i "$INPUT" \
    -vf "fps=${FPS},scale='min(${MAX_WIDTH},iw)':-2:flags=lanczos" \
    -q:v "$QSCALE" \
    "$OUTDIR/frame_%04d.jpg"
fi

COUNT=$(ls -1 "$OUTDIR"/frame_*."$EXT" | wc -l | tr -d ' ')
TOTAL_KB=$(du -sk "$OUTDIR" | awk '{print $1}')

cat > "$OUTDIR/manifest.json" <<JSON
{
  "frameCount": ${COUNT},
  "ext": "${EXT}",
  "pattern": "frame_%04d.${EXT}",
  "durationSec": ${DURATION},
  "totalSizeKB": ${TOTAL_KB}
}
JSON

echo "Done! Extracted ${COUNT} ${EXT} frames (${TOTAL_KB} KB total) into ${OUTDIR}"
