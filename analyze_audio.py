import wave
import struct
import math

def analyze_audio(filename):
    with wave.open(filename, 'r') as wav:
        nframes = wav.getnframes()
        framerate = wav.getframerate()
        channels = wav.getnchannels()
        sampwidth = wav.getsampwidth()
        
        chunk_size = framerate # 1 second chunks
        num_chunks = nframes // chunk_size
        
        peaks = []
        
        for i in range(num_chunks):
            data = wav.readframes(chunk_size)
            # Unpack depending on channels and sampwidth (assumed 16-bit)
            if sampwidth == 2:
                fmt = f"<{len(data)//2}h"
                samples = struct.unpack(fmt, data)
                
                # Calculate RMS
                rms = math.sqrt(sum(s**2 for s in samples) / len(samples))
                peaks.append((i, rms))
                
        # Sort by loudest
        peaks.sort(key=lambda x: x[1], reverse=True)
        
        print("Loudest moments in the track:")
        for time_sec, rms in peaks[:10]:
            mins = time_sec // 60
            secs = time_sec % 60
            print(f"Time: {mins:02d}:{secs:02d} | Intensity: {rms:.2f}")

analyze_audio('assets/vinheta/audio/temp_analyze.wav')
