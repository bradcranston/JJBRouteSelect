// Global state
let allRoutes = [];
let filteredRoutes = [];

// Day order for sorting
const dayOrder = { 'MON': 1, 'TUE': 2, 'WED': 3, 'THU': 4, 'FRI': 5, 'SAT': 6, 'SUN': 7 };

/**
 * Window function for FileMaker to call
 * @param {string} jsonString - JSON string containing route data
 */
window.renderRoutes = function(jsonString) {
  try {
    const data = JSON.parse(jsonString);
    allRoutes = processRouteData(data);
    filteredRoutes = [...allRoutes];
    renderTable(filteredRoutes);
  } catch (error) {
    console.error('Error parsing JSON data:', error);
    showError('Failed to load route data');
  }
};

/**
 * Process and sort route data
 * @param {Array} data - Raw route data from FileMaker
 * @returns {Array} Processed and sorted routes
 */
function processRouteData(data) {
  return data
    .map(record => ({
      day: record.fieldData.Day || '',
      name: record.fieldData.Name || '',
      routeNumber: record.fieldData._RouteNumber || '',
      recordId: record.recordId,
      id: record.fieldData.__ID
    }))
    .sort((a, b) => {
      // Sort by day
      const dayCompare = (dayOrder[a.day] || 99) - (dayOrder[b.day] || 99);
      if (dayCompare !== 0) return dayCompare;
      
      // Then by name
      const nameCompare = a.name.localeCompare(b.name);
      if (nameCompare !== 0) return nameCompare;
      
      // Then by route number
      return a.routeNumber.localeCompare(b.routeNumber, undefined, { numeric: true });
    });
}

/**
 * Render the route table
 * @param {Array} routes - Routes to display
 */
function renderTable(routes) {
  const tbody = document.getElementById('routeTableBody');
  
  if (routes.length === 0) {
    tbody.innerHTML = '<tr><td colspan="3" class="no-results">No routes found</td></tr>';
    return;
  }
  
  tbody.innerHTML = routes.map(route => `
    <tr data-id="${route.id}" data-record-id="${route.recordId}">
      <td>${escapeHtml(route.day)}</td>
      <td>${escapeHtml(route.name)}</td>
      <td>${escapeHtml(route.routeNumber)}</td>
    </tr>
  `).join('');
  
  // Add click handlers to rows
  tbody.querySelectorAll('tr').forEach(row => {
    row.addEventListener('click', handleRowClick);
  });
}

/**
 * Handle row click
 * @param {Event} event - Click event
 */
function handleRowClick(event) {
  const row = event.currentTarget;
  
  // Remove previous selection
  document.querySelectorAll('tbody tr.selected').forEach(r => {
    r.classList.remove('selected');
  });
  
  // Add selection to clicked row
  row.classList.add('selected');
  
  const recordId = row.dataset.recordId;
  const id = row.dataset.id;
  
  // Call FileMaker script if window function exists
  if (window.FileMaker) {
    window.FileMaker.PerformScript('Route Picker', JSON.stringify({ mode: 'select', recordId, id }));
  } else {
    console.log('Route selected:', { mode: 'select', recordId, id });
  }
}

/**
 * Filter routes based on search input
 * @param {string} searchTerm - Search term to filter by
 */
function filterRoutes(searchTerm) {
  const term = searchTerm.toLowerCase().trim();
  
  if (!term) {
    filteredRoutes = [...allRoutes];
  } else {
    filteredRoutes = allRoutes.filter(route => {
      return route.day.toLowerCase().includes(term) ||
             route.name.toLowerCase().includes(term) ||
             route.routeNumber.toLowerCase().includes(term);
    });
  }
  
  renderTable(filteredRoutes);
}

/**
 * Escape HTML to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Show error message
 * @param {string} message - Error message to display
 */
function showError(message) {
  const tbody = document.getElementById('routeTableBody');
  tbody.innerHTML = `<tr><td colspan="3" class="no-results" style="color: #d32f2f;">${escapeHtml(message)}</td></tr>`;
}

// Initialize filter input listener
document.addEventListener('DOMContentLoaded', () => {
  const filterInput = document.getElementById('filterInput');
  
  filterInput.addEventListener('input', (e) => {
    filterRoutes(e.target.value);
  });
  
  // Load initial data if available in global scope (for testing)
  if (window.initialRouteData) {
    window.renderRoutes(JSON.stringify(window.initialRouteData));
  }
});