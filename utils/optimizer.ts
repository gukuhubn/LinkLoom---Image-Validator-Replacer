/**
 * Cleans and optimizes a search query for image search.
 * 1. Removes special characters.
 * 2. Adds relevant keywords.
 * 3. Limits word count to focus on importance.
 */
export const optimizeSearchQuery = (context: string): string => {
  if (!context) return "high quality placeholder image";

  // Remove special characters and extra spaces
  let query = context
    .replace(/[^\w\s]/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Split into words
  const words = query.split(' ');

  // Limit to 5-7 most important words (taking the first 6 for balance)
  const limitedWords = words.slice(0, 6);

  // Reconstruct
  let optimized = limitedWords.join(' ');

  // Add quality modifiers if not present
  if (!optimized.toLowerCase().includes('high quality')) {
    optimized += ' high quality';
  }
  
  if (!optimized.toLowerCase().includes('professional')) {
    optimized += ' professional';
  }

  return optimized;
};