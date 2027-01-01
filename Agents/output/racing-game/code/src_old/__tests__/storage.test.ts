import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { loadBestTime, saveBestTime } from '../storage';
import { BEST_TIME_KEY } from '../constants';

describe('storage.ts', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(Storage.prototype, 'getItem');
    vi.spyOn(Storage.prototype, 'setItem');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should return null when no best time is stored', () => {
    const time = loadBestTime();
    expect(time).toBeNull();
    expect(localStorage.getItem).toHaveBeenCalledWith(BEST_TIME_KEY);
  });

  it('should save and load a valid best time', () => {
    const testTime = 123.45;
    saveBestTime(testTime);
    
    expect(localStorage.setItem).toHaveBeenCalledWith(BEST_TIME_KEY, testTime.toString());
    
    const loadedTime = loadBestTime();
    expect(loadedTime).toBe(testTime);
  });

  it('should handle corrupted data gracefully by returning null', () => {
    localStorage.setItem(BEST_TIME_KEY, 'invalid-number-string');
    const time = loadBestTime();
    expect(time).toBeNull();
  });

  it('should handle localStorage being disabled (SecurityError/QuotaExceededError)', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    // Should not throw
    expect(() => loadBestTime()).not.toThrow();
    expect(() => saveBestTime(100)).not.toThrow();

    // Should return null for load
    expect(loadBestTime()).toBeNull();
  });

  it('should overwrite existing best time with a new one', () => {
    saveBestTime(100.0);
    saveBestTime(90.0);
    
    expect(loadBestTime()).toBe(90.0);
  });
});