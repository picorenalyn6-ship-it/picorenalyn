(function () {
  var SHIPPING = 50; // change or set to 0 for free shipping
  var cart = [];
  var pending = null; // product waiting for a shade choice
  try { cart = JSON.parse(localStorage.getItem('ling-cart')) || []; } catch (e) { cart = []; }

  function $(id) { return document.getElementById(id); }
  function peso(n) { return '₱' + n.toLocaleString('en-PH'); }
  function save() { try { localStorage.setItem('ling-cart', JSON.stringify(cart)); } catch (e) {} }
  function subtotal() { return cart.reduce(function (s, i) { return s + i.price * i.qty; }, 0); }

  function openCart()  { $('cart-drawer').classList.add('open'); $('overlay').classList.add('show'); }
  function closeCart() { $('cart-drawer').classList.remove('open'); $('overlay').classList.remove('show'); }

  function parseShades(str) {
    if (!str) { return []; }
    return str.split(',').map(function (s) {
      var p = s.split(':');
      return { name: p[0].trim(), color: (p[1] || '').trim() };
    });
  }

  function addItem(p, shade, qty) {
    var found = cart.filter(function (i) {
      return i.name === p.name && (i.shade || '') === shade;
    })[0];
    if (found) { found.qty += qty; }
    else { cart.push({ name: p.name, shade: shade, price: p.price, img: p.img, qty: qty }); }
    save(); render();
  }

  function finish(mode) { if (mode === 'buy') { openCheckout(); } else { openCart(); } }

  // ----- Product buttons -----
  function handleProduct(btn, mode) {
    var p = { name: btn.dataset.name, price: Number(btn.dataset.price), img: btn.dataset.img };
    var shades = parseShades(btn.dataset.shades);
    if (shades.length === 0) { addItem(p, '', 1); finish(mode); return; }
    openShade(p, shades, mode);
  }

  // ----- Shade window -----
  function openShade(p, shades, mode) {
    pending = { p: p, mode: mode, shade: '', qty: 1 };
    $('sh-img').src = p.img;
    $('sh-name').textContent = p.name;
    $('sh-price').textContent = peso(p.price);
    $('sh-qty').textContent = 1;
    $('sh-chosen').textContent = 'Please select';
    $('sh-error').textContent = '';
    $('sh-confirm').textContent = mode === 'buy' ? 'Buy Now' : 'Add to Cart';
    $('sh-list').innerHTML = shades.map(function (s) {
      var dot = s.color ? '<i style="background:' + s.color + '"></i>' : '';
      return '<button type="button" class="shade-chip" data-shade="' + s.name + '">' + dot + s.name + '</button>';
    }).join('');
    $('shade-modal').classList.add('show');
  }
  function closeShade() { $('shade-modal').classList.remove('show'); pending = null; }

  // ----- Cart -----
  function render() {
    var count = cart.reduce(function (s, i) { return s + i.qty; }, 0);
    $('cart-count').textContent = count;
    $('cart-total').textContent = peso(subtotal());

    if (cart.length === 0) {
      $('cart-items').innerHTML = '<p class="empty">Your cart is empty.</p>';
      return;
    }
    $('cart-items').innerHTML = cart.map(function (i, idx) {
      var shadeLine = i.shade ? '<span class="shade-tag">Shade: ' + i.shade + '</span>' : '';
      return '<div class="cart-row">' +
        '<img src="' + i.img + '" alt="">' +
        '<div class="cart-info"><strong>' + i.name + '</strong>' + shadeLine +
        '<span class="price">' + peso(i.price) + '</span>' +
        '<div class="qty">' +
          '<button type="button" data-act="minus" data-i="' + idx + '">−</button>' +
          '<span>' + i.qty + '</span>' +
          '<button type="button" data-act="plus" data-i="' + idx + '">+</button>' +
        '</div></div>' +
        '<button type="button" class="remove" data-act="remove" data-i="' + idx + '">Delete</button>' +
        '</div>';
    }).join('');
  }

  // ----- Checkout -----
  function openCheckout() {
    if (cart.length === 0) { return; }
    closeCart();
    $('summary').innerHTML = cart.map(function (i) {
      var label = i.name + (i.shade ? ' (' + i.shade + ')' : '') + ' × ' + i.qty;
      return '<div class="sum-row"><span>' + label + '</span><span>' + peso(i.price * i.qty) + '</span></div>';
    }).join('') +
      '<div class="sum-row"><span>Shipping</span><span>' + peso(SHIPPING) + '</span></div>' +
      '<div class="sum-row total"><span>Total Payment</span><span>' + peso(subtotal() + SHIPPING) + '</span></div>';
    $('checkout-step').hidden = false;
    $('success-step').hidden = true;
    $('checkout-modal').classList.add('show');
  }
  function closeCheckout() { $('checkout-modal').classList.remove('show'); }

  // ----- Click handling -----
  document.addEventListener('click', function (e) {
    var add = e.target.closest('.add-btn');
    var buy = e.target.closest('.order-btn');
    var chip = e.target.closest('.shade-chip');

    if (add) { handleProduct(add, 'cart'); }
    if (buy) { handleProduct(buy, 'buy'); }

    if (chip && pending) {
      document.querySelectorAll('.shade-chip').forEach(function (c) { c.classList.remove('selected'); });
      chip.classList.add('selected');
      pending.shade = chip.dataset.shade;
      $('sh-chosen').textContent = pending.shade;
      $('sh-error').textContent = '';
    }

    var act = e.target.dataset.act;
    if (act) {
      var i = Number(e.target.dataset.i);
      if (act === 'plus') { cart[i].qty++; }
      if (act === 'minus') { cart[i].qty--; if (cart[i].qty < 1) { cart.splice(i, 1); } }
      if (act === 'remove') { cart.splice(i, 1); }
      save(); render();
    }
  });

  $('sh-plus').addEventListener('click', function () {
    if (pending) { pending.qty++; $('sh-qty').textContent = pending.qty; }
  });
  $('sh-minus').addEventListener('click', function () {
    if (pending && pending.qty > 1) { pending.qty--; $('sh-qty').textContent = pending.qty; }
  });
  $('sh-confirm').addEventListener('click', function () {
    if (!pending) { return; }
    if (!pending.shade) { $('sh-error').textContent = 'Please select a shade first.'; return; }
    var item = pending;
    closeShade();
    addItem(item.p, item.shade, item.qty);
    finish(item.mode);
  });
  $('sh-close').addEventListener('click', closeShade);

  $('cart-btn').addEventListener('click', openCart);
  $('cart-close').addEventListener('click', closeCart);
  $('overlay').addEventListener('click', closeCart);
  $('checkout-btn').addEventListener('click', openCheckout);
  $('checkout-close').addEventListener('click', closeCheckout);
  $('success-close').addEventListener('click', closeCheckout);

  // ----- Place order -----
  $('checkout-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var orderId = 'LING-' + Date.now().toString().slice(-6);
    var total = subtotal() + SHIPPING;
    var order = {
      id: orderId,
      name: $('c-name').value,
      phone: $('c-phone').value,
      address: $('c-address').value,
      payment: $('c-pay').value,
      items: cart,
      total: total,
      date: new Date().toLocaleString()
    };
    try {
      var orders = JSON.parse(localStorage.getItem('ling-orders')) || [];
      orders.push(order);
      localStorage.setItem('ling-orders', JSON.stringify(orders));
    } catch (err) {}

    $('s-name').textContent = order.name;
    $('s-id').textContent = orderId;
    $('s-total').textContent = 'Total: ' + peso(total) + ' (' + order.payment + ')';
    $('checkout-step').hidden = true;
    $('success-step').hidden = false;

    cart = []; save(); render();
    this.reset();
  });

  render();
})(); 
