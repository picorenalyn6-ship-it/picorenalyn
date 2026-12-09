(function () {
  var SHIPPING = 50; // set to 0 for free shipping
  var cart = [];
  var pending = null;

  try {
    cart = JSON.parse(localStorage.getItem('ling-cart')) || [];
  } catch (e) {
    cart = [];
  }

  function $(id) { return document.getElementById(id); }
  function peso(n) { return '₱' + Number(n || 0).toLocaleString('en-PH'); }
  function save() {
    try { localStorage.setItem('ling-cart', JSON.stringify(cart)); } catch (e) {}
  }
  function subtotal() {
    return cart.reduce(function (sum, item) {
      return sum + (Number(item.price) || 0) * item.qty;
    }, 0);
  }

  function openCart() {
    if ($('cart-drawer')) $('cart-drawer').classList.add('open');
    if ($('overlay')) $('overlay').classList.add('show');
  }

  function closeCart() {
    if ($('cart-drawer')) $('cart-drawer').classList.remove('open');
    if ($('overlay')) $('overlay').classList.remove('show');
  }

  function parseShades(str) {
    if (!str) return [];
    return str.split(',').map(function (s) {
      var parts = s.split(':');
      return {
        name: (parts[0] || '').trim(),
        color: (parts[1] || '').trim()
      };
    }).filter(function (s) { return s.name; });
  }

  function addItem(p, shade, qty) {
    var cleanShade = shade || '';
    var found = cart.find(function (item) {
      return item.name === p.name && (item.shade || '') === cleanShade;
    });

    if (found) {
      found.qty += qty;
    } else {
      cart.push({
        name: p.name,
        shade: cleanShade,
        price: Number(p.price) || 0,
        img: p.img || '',
        qty: qty
      });
    }

    save();
    render();
  }

  function finish(mode) {
    if (mode === 'buy') {
      openCheckout();
    } else {
      openCart();
    }
  }

  function handleProduct(btn, mode) {
    var name = btn.dataset.name || btn.dataset.product || 'Product';
    var price = Number(btn.dataset.price) || 0;
    var img = btn.dataset.img || '';
    var p = { name: name, price: price, img: img };
    var shades = parseShades(btn.dataset.shades);

    if (shades.length === 0) {
      addItem(p, '', 1);
      finish(mode);
      return;
    }

    openShade(p, shades, mode);
  }

  function openShade(p, shades, mode) {
    pending = { p: p, mode: mode, shade: '', qty: 1 };
    $('sh-img').src = p.img;
    $('sh-img').alt = p.name;
    $('sh-name').textContent = p.name;
    $('sh-price').textContent = peso(p.price);
    $('sh-qty').textContent = '1';
    $('sh-chosen').textContent = 'Please select';
    $('sh-error').textContent = '';
    $('sh-confirm').textContent = mode === 'buy' ? 'Buy Now' : 'Add to Cart';

    $('sh-list').innerHTML = shades.map(function (s) {
      var dot = s.color ? '<i style="background:' + s.color + '"></i>' : '';
      return '<button type="button" class="shade-chip" data-shade="' + s.name + '">' + dot + s.name + '</button>';
    }).join('');

    $('shade-modal').classList.add('show');
  }

  function closeShade() {
    $('shade-modal').classList.remove('show');
    pending = null;
  }

  function render() {
    var count = cart.reduce(function (sum, item) { return sum + item.qty; }, 0);
    if ($('cart-count')) $('cart-count').textContent = count;
    if ($('cart-total')) $('cart-total').textContent = peso(subtotal());

    if (!$('cart-items')) return;

    if (cart.length === 0) {
      $('cart-items').innerHTML = '<p class="empty">Your cart is empty.</p>';
      return;
    }

    $('cart-items').innerHTML = cart.map(function (item, idx) {
      var shadeLine = item.shade ? '<span class="shade-tag">Shade: ' + item.shade + '</span>' : '';
      return (
        '<div class="cart-row">' +
          '<img src="' + item.img + '" alt="' + item.name + '">' +
          '<div class="cart-info">' +
            '<strong>' + item.name + '</strong>' +
            shadeLine +
            '<span class="price">' + peso(item.price) + '</span>' +
            '<div class="qty">' +
              '<button type="button" data-act="minus" data-i="' + idx + '">−</button>' +
              '<span>' + item.qty + '</span>' +
              '<button type="button" data-act="plus" data-i="' + idx + '">+</button>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="remove" data-act="remove" data-i="' + idx + '">Delete</button>' +
        '</div>'
      );
    }).join('');
  }

  function openCheckout() {
    if (cart.length === 0) return;
    closeCart();

    var rows = cart.map(function (item) {
      var label = item.name + (item.shade ? ' (' + item.shade + ')' : '') + ' × ' + item.qty;
      return '<div class="sum-row"><span>' + label + '</span><span>' + peso(item.price * item.qty) + '</span></div>';
    }).join('');

    $('summary').innerHTML =
      rows +
      '<div class="sum-row"><span>Shipping</span><span>' + peso(SHIPPING) + '</span></div>' +
      '<div class="sum-row total"><span>Total Payment</span><span>' + peso(subtotal() + SHIPPING) + '</span></div>';

    $('checkout-step').hidden = false;
    $('success-step').hidden = true;
    $('checkout-modal').classList.add('show');
  }

  function closeCheckout() {
    $('checkout-modal').classList.remove('show');
  }

  // Open / close cart & modals
  if ($('cart-open')) $('cart-open').addEventListener('click', openCart);
  if ($('cart-close')) $('cart-close').addEventListener('click', closeCart);
  if ($('overlay')) $('overlay').addEventListener('click', closeCart);
  if ($('checkout-btn')) $('checkout-btn').addEventListener('click', openCheckout);
  if ($('checkout-close')) $('checkout-close').addEventListener('click', closeCheckout);
  if ($('sh-close')) $('sh-close').addEventListener('click', closeShade);
  if ($('success-close')) $('success-close').addEventListener('click', closeCheckout);

  // Shade modal quantity & confirm
  if ($('sh-minus')) {
    $('sh-minus').addEventListener('click', function () {
      if (!pending || pending.qty <= 1) return;
      pending.qty -= 1;
      $('sh-qty').textContent = pending.qty;
    });
  }

  if ($('sh-plus')) {
    $('sh-plus').addEventListener('click', function () {
      if (!pending) return;
      pending.qty += 1;
      $('sh-qty').textContent = pending.qty;
    });
  }

  if ($('sh-confirm')) {
    $('sh-confirm').addEventListener('click', function () {
      if (!pending) return;
      if (!pending.shade) {
        $('sh-error').textContent = 'Please select a shade first.';
        return;
      }
      addItem(pending.p, pending.shade, pending.qty);
      var mode = pending.mode;
      closeShade();
      finish(mode);
    });
  }

  // Checkout form submission
  if ($('checkout-form')) {
    $('checkout-form').addEventListener('submit', function (e) {
      e.preventDefault();
      if (cart.length === 0) return;

      var customerName = $('c-name').value.trim();
      var totalAmount = subtotal() + SHIPPING;
      var orderId = 'LING-' + Math.floor(100000 + Math.random() * 900000);

      cart = [];
      save();
      render();

      $('s-name').textContent = customerName;
      $('s-id').textContent = orderId;
      $('s-total').textContent = 'Total Paid: ' + peso(totalAmount) + ' (' + $('c-pay').value + ')';

      $('checkout-step').hidden = true;
      $('success-step').hidden = false;
      this.reset();
    });
  }

  // Delegated clicks for product buttons, shade chips, and cart controls
  document.addEventListener('click', function (e) {
    var add = e.target.closest('.add-btn');
    var buy = e.target.closest('.order-btn');
    var chip = e.target.closest('.shade-chip');

    if (add) handleProduct(add, 'cart');
    if (buy) handleProduct(buy, 'buy');

    if (chip && pending) {
      document.querySelectorAll('.shade-chip').forEach(function (c) {
        c.classList.remove('selected');
      });
      chip.classList.add('selected');
      pending.shade = chip.dataset.shade;
      $('sh-chosen').textContent = pending.shade;
      $('sh-error').textContent = '';
    }

    var actBtn = e.target.closest('[data-act]');
    if (actBtn) {
      var act = actBtn.dataset.act;
      var idx = Number(actBtn.dataset.i);
      var item = cart[idx];
      if (!item) return;

      if (act === 'plus') {
        item.qty += 1;
      } else if (act === 'minus') {
        item.qty -= 1;
        if (item.qty <= 0) cart.splice(idx, 1);
      } else if (act === 'remove') {
        cart.splice(idx, 1);
      }

      save();
      render();
    }
  });

  render();
})();