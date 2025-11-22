export function createPageUrl(pageName, params = {}) {
  // Remove .js extension if present
  const cleanPageName = pageName.replace(/\.jsx?$/, '');
  
  // Build query string if params provided
  const queryString = Object.keys(params).length > 0
    ? '?' + new URLSearchParams(params).toString()
    : '';
  
  return `/${cleanPageName}${queryString}`;
}

export default { createPageUrl };