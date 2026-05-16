const cfg = window.SITE_CONFIG || {};
const products = cfg.products || [];
let cart = JSON.parse(localStorage.getItem('iceFactoryCart') || '[]');

function currencyLabel() {
  return cfg.currency || 'د.ل';
}

function formatPrice(value) {
  if (!value) return 'حسب الكمية';
  return `${Number(value).toFixed(2)} ${currencyLabel()}`;
}

function sanitizePhone(phone) {
  return String(phone || '').replace(/\D/g, '');
}

function openWhatsApp(message) {
  const phone = sanitizePhone(cfg.whatsappNumber || '');
  if (!phone) {
    alert('أضف رقم الواتساب في ملف config.js أولاً');
    return;
  }
  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
}

function createStars() {
  const canvas = document.getElementById('iceCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let particles = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    particles = Array.from({ length: Math.min(70, Math.floor(window.innerWidth / 18)) }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2.2 + 0.5,
      s: Math.random() * 0.4 + 0.08,
      a: Math.random() * 0.5 + 0.2
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      p.y += p.s;
      if (p.y > canvas.height) p.y = -10;
      ctx.beginPath();
      ctx.fillStyle = `rgba(173, 233, 255, ${p.a})`;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    requestAnimationFrame(draw);
  }

  resize();
  draw();
  window.addEventListener('resize', resize);
}

function applySiteConfig() {
  document.querySelectorAll('[data-bind="businessNameEn"]').forEach(el => el.textContent = cfg.businessNameEn || 'ICE PLUS');
  document.querySelectorAll('[data-bind="businessNameAr"]').forEach(el => el.textContent = cfg.businessNameAr || 'مصنع الثلج');
  document.querySelectorAll('[data-bind="location"]').forEach(el => el.textContent = cfg.location || 'طرابلس - ليبيا');
  document.querySelectorAll('[data-bind="workingHours"]').forEach(el => el.textContent = cfg.workingHours || 'يوميًا');
  document.querySelectorAll('[data-bind="contactDisplay"]').forEach(el => el.textContent = cfg.contactDisplay || '+218');
  document.querySelectorAll('[data-whatsapp-link]').forEach(el => {
    const message = el.dataset.message || 'السلام عليكم، نبي نتواصل معاكم بخصوص الطلبات';
    el.addEventListener('click', (e) => {
      if (el.tagName.toLowerCase() === 'a') e.preventDefault();
      openWhatsApp(message);
    });
  });
  if (document.body.dataset.pageTitle) {
    document.title = `${cfg.businessNameAr || 'مصنع الثلج'} | ${document.body.dataset.pageTitle}`;
  }
  populateCitySelects();
}

function populateCitySelects() {
  const selects = document.querySelectorAll('[data-role="city-select"]');
  if (!selects.length) return;
  const options = [`<option value="">اختر المدينة</option>`]
    .concat((cfg.deliveryCities || []).map(city => `<option value="${city.label}" data-price="${city.price}">${city.label} — ${city.price} ${currencyLabel()}</option>`));
  selects.forEach(select => {
    const current = select.value;
    select.innerHTML = options.join('');
    if (current) select.value = current;
  });
}

function renderProducts(items = products) {
  const grid = document.getElementById('productsGrid');
  if (!grid) return;
  grid.innerHTML = items.map(product => `
    <article class="product-card glass-panel">
      <span class="status ${product.status === 'available' ? 'available' : 'muted'}">${product.status === 'available' ? 'متوفر' : 'للطلب المسبق'}</span>
      <div class="product-thumb ${product.tone}"><i class="bi ${product.icon}"></i></div>
      <h3>${product.name}</h3>
      <p>${product.desc}</p>
      <div class="card-bottom multi-actions">
        <strong>${formatPrice(product.price)}</strong>
        <div class="card-actions">
          <a href="product.html?id=${product.id}">عرض</a>
          ${product.price ? `<button class="btn-secondary add-btn" data-id="${product.id}">أضف</button>` : `<a href="contact.html">اطلب الآن</a>`}
        </div>
      </div>
    </article>
  `).join('');

  document.querySelectorAll('.add-btn').forEach(btn => {
    btn.addEventListener('click', () => addToCart(Number(btn.dataset.id)));
  });
}

function addToCart(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;
  const existing = cart.find(item => item.id === id);
  if (existing) existing.qty += 1;
  else cart.push({ id: product.id, name: product.name, price: product.price, qty: 1 });
  persistCart();
  openCart();
}

function persistCart() {
  localStorage.setItem('iceFactoryCart', JSON.stringify(cart));
  renderCart();
}

function changeQty(id, diff) {
  cart = cart.map(item => item.id === id ? { ...item, qty: item.qty + diff } : item).filter(item => item.qty > 0);
  persistCart();
}

function getSelectedCity() {
  const citySelect = document.getElementById('citySelect');
  if (!citySelect) return { label: '', price: 0 };
  const selectedOption = citySelect.options[citySelect.selectedIndex];
  return {
    label: citySelect.value || '',
    price: Number(selectedOption?.dataset?.price || 0)
  };
}

function renderCart() {
  const cartItems = document.getElementById('cartItems');
  const cartCount = document.getElementById('cartCount');
  const subtotalText = document.getElementById('subtotalText');
  const shippingText = document.getElementById('shippingText');
  const grandTotalText = document.getElementById('grandTotalText');

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const city = getSelectedCity();
  const shipping = city.price;
  const grand = subtotal + shipping;

  if (cartCount) cartCount.textContent = cart.reduce((sum, item) => sum + item.qty, 0);
  if (subtotalText) subtotalText.textContent = subtotal ? `${subtotal.toFixed(2)} ${currencyLabel()}` : `0.00 ${currencyLabel()}`;
  if (shippingText) shippingText.textContent = `${shipping.toFixed(2)} ${currencyLabel()}`;
  if (grandTotalText) grandTotalText.textContent = `${grand.toFixed(2)} ${currencyLabel()}`;

  if (!cartItems) return;
  if (!cart.length) {
    cartItems.innerHTML = '<p class="cart-empty">سلتك فارغة.</p>';
    return;
  }

  cartItems.innerHTML = cart.map(item => `
    <div class="cart-row">
      <div class="cart-item-info">
        <strong>${item.name}</strong>
        <small>${formatPrice(item.price)} × ${item.qty}</small>
      </div>
      <div class="qty-actions">
        <button type="button" data-action="plus" data-id="${item.id}">+</button>
        <span>${item.qty}</span>
        <button type="button" data-action="minus" data-id="${item.id}">−</button>
      </div>
    </div>
  `).join('');

  cartItems.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => changeQty(Number(btn.dataset.id), btn.dataset.action === 'plus' ? 1 : -1));
  });
}

function openCart() {
  const drawer = document.getElementById('cartDrawer');
  if (drawer) drawer.classList.add('open');
}

function closeCart() {
  const drawer = document.getElementById('cartDrawer');
  if (drawer) drawer.classList.remove('open');
}

function populateCategoryFilter() {
  const select = document.getElementById('categoryFilter');
  if (!select) return;
  const categories = ['all', ...new Set(products.map(product => product.category))];
  select.innerHTML = categories.map(key => `<option value="${key}">${(cfg.categoryLabels || {})[key] || key}</option>`).join('');
}

function initProductsPage() {
  populateCategoryFilter();
  renderProducts();
  renderCart();

  const searchInput = document.getElementById('searchInput');
  const categoryFilter = document.getElementById('categoryFilter');
  const citySelect = document.getElementById('citySelect');
  const sendOrderBtn = document.getElementById('sendOrderBtn');

  function applyFilters() {
    const q = (searchInput?.value || '').trim().toLowerCase();
    const category = categoryFilter?.value || 'all';
    const filtered = products.filter(product => {
      const matchCategory = category === 'all' || product.category === category;
      const matchSearch = product.name.toLowerCase().includes(q) || product.desc.toLowerCase().includes(q);
      return matchCategory && matchSearch;
    });
    renderProducts(filtered);
  }

  function sendOrderToWhatsApp() {
    const firstName = document.getElementById('orderFirstName')?.value.trim();
    const lastName = document.getElementById('orderLastName')?.value.trim();
    const phone = document.getElementById('orderPhone')?.value.trim();
    const city = getSelectedCity();
    const fullName = `${firstName || ''} ${lastName || ''}`.trim();

    if (!cart.length) return alert('السلة فارغة. أضف منتجات أولاً.');
    if (!firstName || !phone || !city.label) return alert('عبّي الاسم والهاتف والمدينة أولاً.');

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const lines = cart.map((item, index) => `${index + 1}- ${item.name} | الكمية: ${item.qty} | السعر: ${formatPrice(item.price)}`).join('\n');
    const message = `السلام عليكم، نبي نطلب من ${cfg.businessNameAr || 'المصنع'}:%0A%0Aالاسم: ${fullName}%0Aالهاتف: ${phone}%0Aالمدينة: ${city.label}%0A%0Aالطلبات:%0A${lines}%0A%0Aالإجمالي: ${subtotal.toFixed(2)} ${currencyLabel()}%0Aالشحن: ${city.price.toFixed(2)} ${currencyLabel()}%0Aالإجمالي الكلي: ${(subtotal + city.price).toFixed(2)} ${currencyLabel()}`;
    openWhatsApp(message.replace(/%0A/g, '\n'));
  }

  searchInput?.addEventListener('input', applyFilters);
  categoryFilter?.addEventListener('change', applyFilters);
  citySelect?.addEventListener('change', renderCart);
  sendOrderBtn?.addEventListener('click', sendOrderToWhatsApp);

  document.getElementById('openCartBtn')?.addEventListener('click', openCart);
  document.getElementById('closeCartBtn')?.addEventListener('click', closeCart);
  document.getElementById('cartMask')?.addEventListener('click', closeCart);
}

function initProductDetailPage() {
  const params = new URLSearchParams(window.location.search);
  const id = Number(params.get('id') || 1);
  const product = products.find(p => p.id === id) || products[0];
  const detailName = document.getElementById('detailName');
  const detailDesc = document.getElementById('detailDesc');
  const detailPrice = document.getElementById('detailPrice');
  const detailStatus = document.getElementById('detailStatus');
  const detailThumb = document.getElementById('detailThumb');
  const detailAddBtn = document.getElementById('detailAddBtn');

  if (detailName) detailName.textContent = product.name;
  if (detailDesc) detailDesc.textContent = product.desc;
  if (detailPrice) detailPrice.textContent = formatPrice(product.price);
  if (detailStatus) {
    detailStatus.textContent = product.status === 'available' ? 'متوفر' : 'للطلب المسبق';
    detailStatus.className = `status static-status ${product.status === 'available' ? 'available' : 'muted'}`;
  }
  if (detailThumb) {
    detailThumb.className = `product-thumb large-thumb ${product.tone}`;
    detailThumb.innerHTML = `<i class="bi ${product.icon}"></i>`;
  }
  if (detailAddBtn) {
    if (product.price) {
      detailAddBtn.addEventListener('click', () => addToCart(product.id));
    } else {
      detailAddBtn.textContent = 'اطلب على واتساب';
      detailAddBtn.addEventListener('click', () => openWhatsApp(`السلام عليكم، نبي استفسر عن: ${product.name}`));
    }
  }
}

function initContactPage() {
  const button = document.getElementById('contactSendBtn');
  button?.addEventListener('click', () => {
    const name = document.getElementById('contactName')?.value.trim();
    const phone = document.getElementById('contactPhone')?.value.trim();
    const type = document.getElementById('contactType')?.value.trim();
    const details = document.getElementById('contactDetails')?.value.trim();

    if (!name || !phone) return alert('عبّي الاسم والهاتف أولاً.');
    const message = `السلام عليكم، عندي استفسار من موقع ${cfg.businessNameAr || 'مصنع الثلج'}\n\nالاسم: ${name}\nالهاتف: ${phone}\nنوع الطلب: ${type || '-'}\nالتفاصيل: ${details || '-'}`;
    openWhatsApp(message);
  });
}

createStars();
applySiteConfig();
if (document.body.dataset.page === 'products') initProductsPage();
else if (document.body.dataset.page === 'product-detail') initProductDetailPage();
else if (document.body.dataset.page === 'contact') initContactPage();
else renderCart();