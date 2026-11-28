/**
 * Client-side script for Shop Management System
 */

document.addEventListener('DOMContentLoaded', function () {
  // 1. Mobile Sidebar Toggle
  const sidebar = document.getElementById('sidebar');
  const sidebarToggle = document.getElementById('sidebarToggle');
  const backdrop = document.getElementById('sidebarBackdrop');

  if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener('click', function () {
      sidebar.classList.toggle('show');
      if (backdrop) backdrop.classList.toggle('show');
    });
  }

  if (backdrop && sidebar) {
    backdrop.addEventListener('click', function () {
      sidebar.classList.remove('show');
      backdrop.classList.remove('show');
    });
  }

  // 2. Confirmation modals/prompts for destructive actions
  document.querySelectorAll('form[data-confirm]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      const message = form.getAttribute('data-confirm') || 'Are you sure you want to proceed?';
      if (!confirm(message)) {
        e.preventDefault();
      }
    });
  });

  // 3. Image preview for file inputs
  const imageInput = document.getElementById('photoUploadInput');
  const previewContainer = document.getElementById('imagePreviewContainer');

  if (imageInput && previewContainer) {
    imageInput.addEventListener('change', function () {
      previewContainer.innerHTML = '';
      const files = Array.from(imageInput.files);

      if (files.length > 5) {
        alert('You can upload a maximum of 5 photos.');
        imageInput.value = '';
        return;
      }

      files.forEach((file) => {
        if (!file.type.startsWith('image/')) return;

        const reader = new FileReader();
        reader.onload = function (e) {
          const col = document.createElement('div');
          col.className = 'col-auto position-relative';
          col.innerHTML = `
            <img src="${e.target.result}" class="img-thumbnail" style="width: 100px; height: 100px; object-fit: cover;">
            <span class="badge bg-secondary position-absolute top-0 end-0 m-1">${Math.round(file.size / 1024)} KB</span>
          `;
          previewContainer.appendChild(col);
        };
        reader.readAsDataURL(file);
      });
    });
  }

  // 4. Dynamic Order Creation: Add / Remove items and live calculation
  const orderItemsTable = document.getElementById('orderItemsTable');
  const addOrderItemBtn = document.getElementById('addOrderItemBtn');
  const grandTotalEl = document.getElementById('grandTotalDisplay');

  if (orderItemsTable && addOrderItemBtn) {
    function calculateTotals() {
      let total = 0;
      const rows = orderItemsTable.querySelectorAll('tbody tr.order-item-row');

      rows.forEach(function (row) {
        const select = row.querySelector('.product-select');
        const qtyInput = row.querySelector('.quantity-input');
        const priceDisplay = row.querySelector('.unit-price-display');
        const subtotalDisplay = row.querySelector('.subtotal-display');

        const selectedOption = select ? select.options[select.selectedIndex] : null;
        const price = selectedOption && selectedOption.dataset.price ? parseFloat(selectedOption.dataset.price) : 0;
        const qty = qtyInput ? parseInt(qtyInput.value, 10) || 0 : 0;

        if (priceDisplay) {
          priceDisplay.textContent = '$' + price.toFixed(2);
        }

        const subtotal = price * qty;
        if (subtotalDisplay) {
          subtotalDisplay.textContent = '$' + subtotal.toFixed(2);
        }

        total += subtotal;
      });

      if (grandTotalEl) {
        grandTotalEl.textContent = '$' + total.toFixed(2);
      }
    }

    // Attach listeners to a row
    function attachRowListeners(row) {
      const select = row.querySelector('.product-select');
      const qtyInput = row.querySelector('.quantity-input');
      const removeBtn = row.querySelector('.remove-row-btn');

      if (select) {
        select.addEventListener('change', calculateTotals);
      }
      if (qtyInput) {
        qtyInput.addEventListener('input', calculateTotals);
      }
      if (removeBtn) {
        removeBtn.addEventListener('click', function () {
          const rows = orderItemsTable.querySelectorAll('tbody tr.order-item-row');
          if (rows.length > 1) {
            row.remove();
            calculateTotals();
          } else {
            alert('An order must contain at least one item.');
          }
        });
      }
    }

    // Attach to existing rows
    orderItemsTable.querySelectorAll('tbody tr.order-item-row').forEach(attachRowListeners);

    // Add new row button
    addOrderItemBtn.addEventListener('click', function () {
      const tbody = orderItemsTable.querySelector('tbody');
      const firstRow = tbody.querySelector('tr.order-item-row');
      if (!firstRow) return;

      const newRow = firstRow.cloneNode(true);

      // Reset values in new row
      const select = newRow.querySelector('.product-select');
      if (select) select.selectedIndex = 0;

      const qtyInput = newRow.querySelector('.quantity-input');
      if (qtyInput) qtyInput.value = 1;

      const priceDisplay = newRow.querySelector('.unit-price-display');
      if (priceDisplay) priceDisplay.textContent = '$0.00';

      const subtotalDisplay = newRow.querySelector('.subtotal-display');
      if (subtotalDisplay) subtotalDisplay.textContent = '$0.00';

      tbody.appendChild(newRow);
      attachRowListeners(newRow);
      calculateTotals();
    });

    // Initial calculation on load
    calculateTotals();
  }
});
