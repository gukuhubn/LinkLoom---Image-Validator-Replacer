import { optimizeSearchQuery } from '../utils/optimizer';

// Helper for delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Helper for image load validation (Frontend specific approach)
const validateImageLoad = (url: string, timeoutMs: number): Promise<{ isValid: boolean; width?: number; height?: number }> => {
  return new Promise((resolve) => {
    const img = new Image();
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      resolve({ isValid: false });
    }, timeoutMs);

    img.onload = () => {
      if (!timedOut) {
        clearTimeout(timer);
        resolve({ isValid: true, width: img.width, height: img.height });
      }
    };

    img.onerror = () => {
      if (!timedOut) {
        clearTimeout(timer);
        resolve({ isValid: false });
      }
    };

    img.src = url;
  });
};

/**
 * Validates an image URL.
 * In a browser environment, we have CORS restrictions for HEAD requests.
 * We use a hybrid approach:
 * 1. Try a fetch HEAD request (works for CORS-enabled assets).
 * 2. Fallback to Image() object loading (works for most public images).
 */
export const validateImageUrl = async (url: string, timeout: number = 5000): Promise<{ isValid: boolean; statusCode?: number; error?: string }> => {
  try {
    // Attempt 1: Fetch HEAD (best for status codes)
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    
    try {
      const response = await fetch(url, { 
        method: 'HEAD', 
        signal: controller.signal,
        mode: 'cors' 
      });
      clearTimeout(id);
      
      if (response.ok) {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.startsWith('image/')) {
          return { isValid: true, statusCode: response.status };
        }
      } else if (response.status === 404 || response.status === 403) {
         return { isValid: false, statusCode: response.status, error: `HTTP ${response.status}` };
      }
    } catch (fetchErr) {
      // CORS error or network error, proceed to fallback
      clearTimeout(id);
    }

    // Attempt 2: Image Object (Fallback for CORS opaque resources)
    const imgResult = await validateImageLoad(url, timeout);
    return { 
      isValid: imgResult.isValid, 
      statusCode: imgResult.isValid ? 200 : 0,
      error: imgResult.isValid ? undefined : 'Failed to load image resource'
    };

  } catch (error) {
    return { isValid: false, statusCode: 0, error: error instanceof Error ? error.message : 'Unknown error' };
  }
};

interface GoogleSearchItem {
  link: string;
  mime?: string;
  image?: {
    height: number;
    width: number;
    byteSize: number;
  };
}

interface GoogleSearchResponse {
  items?: GoogleSearchItem[];
  error?: {
    code: number;
    message: string;
  };
}

/**
 * Searches for a replacement image using Google Custom Search API.
 */
export const searchReplacementImage = async (
  context: string,
  apiKey: string,
  searchEngineId: string
): Promise<{ url: string; query: string }> => {
  const query = optimizeSearchQuery(context);
  const endpoint = 'https://www.googleapis.com/customsearch/v1';
  
  const params = new URLSearchParams({
    key: apiKey,
    cx: searchEngineId,
    q: query,
    searchType: 'image',
    imgSize: 'large', // Prefer high res
    safe: 'active',
    num: '3' // Get top 3 to validate
  });

  const response = await fetch(`${endpoint}?${params.toString()}`);
  const data: GoogleSearchResponse = await response.json();

  if (data.error) {
    throw new Error(`Google API Error: ${data.error.message}`);
  }

  if (!data.items || data.items.length === 0) {
    throw new Error('No results found');
  }

  // Validate the results sequentially until one works
  for (const item of data.items) {
    const check = await validateImageUrl(item.link, 3000);
    if (check.isValid) {
      return { url: item.link, query };
    }
  }

  throw new Error('Found images but none validated successfully');
};