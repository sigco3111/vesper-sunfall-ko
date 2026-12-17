"""Independently compare print frames to the two saved camera ranges.

The camera files use WebGL scan order. Their decoders run separately from the
MP4 export. Keep the bottom of each frame visible during the overlaid title.
"""
from pathlib import Path
import argparse, json, subprocess as sp
import imageio_ffmpeg
import numpy as np

root = Path('artifacts')
ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
width, height = 160, 90


def decode(name, count):
    src = root / (name + '.mkv')
    dst = root / (name + '-ref.npy')
    print('Reading', src, flush=True)
    cmd = [ffmpeg, '-nostdin', '-v', 'error', '-xerror', '-threads', '5',
           '-filter_threads', '2', '-i', str(src), '-an', '-vf',
           'vflip,scale=160:90:flags=area:in_range=full:out_range=full,format=rgb24',
           '-fps_mode', 'passthrough', '-f', 'rawvideo', '-']
    with sp.Popen(cmd, stdout=sp.PIPE) as proc:
        data = np.empty((count, height, width, 3), dtype='u1')
        for i in range(0, count, 120):
            batch = data[i:i+120]
            if proc.stdout.readinto(batch) != batch.nbytes:
                raise ValueError(f'Camera original ended around frame {i}')
        if proc.stdout.read(1) or proc.wait() != 0:
            raise ValueError('Unexpected frame count in ' + str(src))
    np.save(dst, data)
    print('Verified', count, 'frames from', src, flush=True)


def compare(prefix):
    info = json.loads((root / 'completion-overlap.json').read_text())
    assert info['matched'] and info['lastPairOffset'] == 0
    join, preroll = info['firstLength'], info['discard']
    first = np.load(root / 'sunfall-ref.npy', mmap_mode='r')
    last = np.load(root / 'completion-ref.npy', mmap_mode='r')
    movie = np.load(root / 'printref.npy', mmap_mode='r')
    assert len(first) == join and len(first) + len(last) - preroll == len(movie) == 4800
    reference = np.concatenate([first, last[preroll:]])
    error = np.full((len(movie), 3), np.nan)
    # Each exposure is compared with its own camera image, its predecessor
    # and its successor. The alignment test is insensitive to RGB offsets.
    for i in range(0, len(movie), 40):
        indexes = np.arange(i, min(i+40, len(movie)))
        start = 33 if i + 40 > 4572 else 0
        output = movie[indexes, start:].astype('f')
        for j, delta in enumerate([-1, 0, 1]):
            original = reference[np.clip(indexes+delta, 0, len(movie)-1), start:]
            diff = output - original
            diff -= diff.mean(axis=(1, 2), keepdims=True)
            error[indexes, j] = np.abs(diff).mean(axis=(1, 2, 3))
    error[0, 0] = error[-1, 2] = np.inf
    offsets = np.argmin(error, axis=1) - 1
    suspect = np.flatnonzero(offsets)
    report = {
        'tested': len(offsets),
        'closestToOwnSourceFrame': int(len(offsets)-len(suspect)),
        'reviewFrames': suspect.tolist(),
        'medianDifference': float(np.median(error[:, 1])),
        'maxDifference': float(np.max(error[:, 1])),
        'checkpoint': join,
        'offsetsAroundCheckpoint': offsets[join-5:join+5].tolist(),
        'lastExposure': int(len(offsets)-1)
    }
    print(json.dumps(report, indent=2)[:720], flush=True)
    (root / (prefix + '-continuity.json')).write_text(json.dumps(report, indent=2))
    if len(suspect) or report['maxDifference'] > 6:
        raise ValueError('Inspect frames marked for review')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('step', choices=['sunfall', 'completion', 'compare', 'all'], default='all', nargs='?')
    parser.add_argument('--prefix', default='Vesper-OneTake')
    args = parser.parse_args()
    if args.step in ('sunfall', 'all'):
        decode('sunfall', 3408)
    if args.step in ('completion', 'all'):
        decode('completion', 1512)
    if args.step in ('compare', 'all'):
        compare(args.prefix)
