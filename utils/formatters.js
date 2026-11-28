/**
 * Utility formatters for UI presentation
 */

/**
 * Format number as currency (e.g. $1,234.50)
 */
function formatCurrency(amount) {
  const num = typeof amount === 'number' ? amount : parseFloat(amount) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num);
}

/**
 * Format date into readable string (e.g. Oct 25, 2026, 06:30 PM)
 */
function formatDate(date) {
  if (!date) return '-';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Format date as YYYY-MM-DD for HTML input[type="date"]
 */
function formatDateInput(date) {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Format MongoDB ObjectId into short 8-char identifier (e.g. #A1B2C3D4)
 */
function formatShortId(id) {
  if (!id) return '';
  const str = id.toString();
  return '#' + str.slice(-8).toUpperCase();
}

/**
 * Return Bootstrap badge class for order statuses
 */
function getStatusBadgeClass(status) {
  switch (status) {
    case 'Pending':
      return 'bg-warning text-dark';
    case 'In Progress':
      return 'bg-info text-dark';
    case 'Completed':
      return 'bg-success text-white';
    default:
      return 'bg-secondary text-white';
  }
}

/**
 * Return Bootstrap badge class for roles
 */
function getRoleBadgeClass(role) {
  switch (role) {
    case 'OWNER':
      return 'bg-primary text-white';
    case 'ITEM_MANAGER':
      return 'bg-success text-white';
    case 'ORDER_MANAGER':
      return 'bg-info text-dark';
    default:
      return 'bg-secondary text-white';
  }
}

module.exports = {
  formatCurrency,
  formatDate,
  formatDateInput,
  formatShortId,
  getStatusBadgeClass,
  getRoleBadgeClass
};
