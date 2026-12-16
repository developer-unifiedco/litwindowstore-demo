const mobileMenu = document.querySelector('#mobile-navigation');
const mobileMenuButton = document.querySelector('[data-mobile-menu]');
const contentPanel = document.querySelector('#storefront-panel');
const panelTitle = document.querySelector('#panel-title');
const panelContent = document.querySelector('#panel-content');
const desktopQuery = window.matchMedia('(min-width: 761px)');
const hoverQuery = window.matchMedia('(hover: hover)');

const storeContact = {
  phone: '+971 6 000 0000',
  email: 'hello@litwindowstore.example',
  address: ['Al Zahra Square', 'Sharjah, United Arab Emirates'],
  mapCoordinates: '25.36068,55.39617',
};

const footerEmail = document.querySelector('[data-store-email]');
footerEmail.textContent = storeContact.email;
footerEmail.href = `mailto:${storeContact.email}`;
document.querySelector('[data-store-phone]').textContent = storeContact.phone;
document.querySelector('[data-store-address]').textContent = storeContact.address.join('\n');

const storeMap = document.querySelector('[data-store-map]');
const mapQuery = encodeURIComponent(storeContact.mapCoordinates);
storeMap.src = `https://www.google.com/maps?q=${mapQuery}&z=17&output=embed`;
storeMap.title = `Map showing ${storeContact.address.join(', ')}`;
document.querySelector('[data-store-map-link]').href = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

const [appointmentIntro, appointmentForm] = document.querySelector('#appointment-content').content.cloneNode(true).children;
const appointmentStatus = appointmentForm.querySelector('.appointment-status');

appointmentForm.addEventListener('input', () => { appointmentStatus.textContent = ''; });
appointmentForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const details = new FormData(appointmentForm);
  const name = details.get('name').trim();
  const email = details.get('email').trim();
  const phone = details.get('phone').trim();
  const notes = details.get('details').trim();
  const lines = [`Name: ${name}`, `Email: ${email}`];
  if (phone) lines.push(`Phone: ${phone}`);
  if (notes) lines.push('', 'Appointment details:', notes);

  const subject = encodeURIComponent('Appointment request for Lit Window Store');
  const body = encodeURIComponent(lines.join('\r\n'));
  appointmentStatus.textContent = 'Send the draft from your email app to complete your request.';
  window.location.href = `mailto:${storeContact.email}?subject=${subject}&body=${body}`;
});

function initCarousel(carousel) {
  const slides = Array.from(carousel.querySelectorAll('[data-carousel-slide]'));
  const indicators = Array.from(carousel.querySelectorAll('[data-carousel-to]'));
  const fills = Array.from(carousel.querySelectorAll('.hero-indicator-fill'));
  const status = carousel.querySelector('[data-carousel-status]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let current = 0;
  let progress;
  let automatic = true;
  let hovering = false;

  function showSlide(index, announce = false) {
    if (index === current) return;
    slides[current].classList.remove('is-current');
    slides[current].inert = true;
    slides[current].setAttribute('aria-hidden', 'true');
    indicators[current].setAttribute('aria-pressed', 'false');

    current = index;
    slides[current].classList.add('is-current');
    slides[current].inert = false;
    slides[current].removeAttribute('aria-hidden');
    indicators[current].setAttribute('aria-pressed', 'true');
    if (announce) status.textContent = slides[current].getAttribute('aria-label');
  }

  function syncRotation() {
    if (!automatic || reducedMotion.matches) {
      progress?.cancel();
      progress = null;
      return;
    }

    const paused = hovering || document.hidden || mobileMenu.open || contentPanel.open
      || slides[current].contains(document.activeElement);
    if (paused) {
      progress?.pause();
      return;
    }

    if (progress) {
      if (progress.playState === 'paused') progress.play();
      return;
    }

    const fill = fills[current].animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
      duration: 3000,
      fill: 'both',
    });
    progress = fill;
    fill.onfinish = () => {
      if (progress !== fill) return;
      fill.cancel();
      progress = null;
      showSlide((current + 1) % slides.length);
      syncRotation();
    };
  }

  carousel.addEventListener('pointerenter', (event) => {
    if (!hoverQuery.matches || event.pointerType !== 'mouse') return;
    hovering = true;
    syncRotation();
  });

  carousel.addEventListener('pointerleave', () => {
    if (!hovering) return;
    hovering = false;
    syncRotation();
  });

  carousel.addEventListener('focusin', (event) => {
    if (event.target.matches(':focus-visible') && !carousel.contains(event.relatedTarget)) {
      automatic = false;
    }
    syncRotation();
  });
  carousel.addEventListener('focusout', () => queueMicrotask(syncRotation));

  function selectSlide(index) {
    automatic = false;
    showSlide(index, true);
    syncRotation();
  }

  indicators.forEach((indicator, index) => {
    indicator.addEventListener('click', () => selectSlide(index));

    indicator.addEventListener('keydown', (event) => {
      const offset = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!offset) return;
      event.preventDefault();
      const next = (index + offset + slides.length) % slides.length;
      selectSlide(next);
      indicators[next].focus();
    });
  });

  reducedMotion.addEventListener('change', syncRotation);
  document.addEventListener('visibilitychange', syncRotation);
  mobileMenu.addEventListener('toggle', syncRotation);
  contentPanel.addEventListener('toggle', syncRotation);

  carousel.querySelector('[data-carousel-controls]').hidden = false;
  syncRotation();
}

initCarousel(document.querySelector('[data-carousel]'));

function initCategoryArches(arches) {
  const defaultArch = arches.querySelector('[data-active]');
  const hoverLayout = window.matchMedia('(min-width: 960px) and (hover: hover) and (pointer: fine)');
  let activeArch = defaultArch;
  let pendingArch;
  let hoverTimer;

  arches.style.setProperty('--arch-count', arches.children.length);
  Array.from(arches.children).forEach((arch, index) => arch.style.setProperty('--arch-index', index));
  arches.setAttribute('data-hover-ready', '');

  function cancelHover() {
    clearTimeout(hoverTimer);
    pendingArch = null;
  }

  function reveal(arch, animate = false) {
    if (arch === activeArch) return;
    arches.toggleAttribute('data-animate', animate);
    activeArch.removeAttribute('data-active');
    arch.setAttribute('data-active', '');
    activeArch = arch;
  }

  arches.addEventListener('pointermove', (event) => {
    if (!hoverLayout.matches || event.pointerType === 'touch') return;
    const arch = event.target.closest('li');
    if (arch && arch === pendingArch) return;
    cancelHover();
    if (!arch || arch === activeArch) return;

    pendingArch = arch;
    hoverTimer = setTimeout(() => {
      if (arch.matches(':hover')) reveal(arch, true);
      pendingArch = null;
    }, 90);
  });

  arches.addEventListener('pointerdown', cancelHover);
  arches.addEventListener('pointerleave', () => {
    cancelHover();
    const focusedArch = arches.querySelector(':focus-visible')?.closest('li');
    reveal(focusedArch ?? defaultArch, !focusedArch);
  });

  arches.addEventListener('focusin', (event) => {
    cancelHover();
    if (event.target.matches(':focus-visible')) reveal(event.target.closest('li'));
  });

  arches.addEventListener('focusout', (event) => {
    if (!arches.contains(event.relatedTarget) && !arches.matches(':hover')) reveal(defaultArch);
  });

  hoverLayout.addEventListener('change', () => {
    cancelHover();
    arches.removeAttribute('data-animate');
  });
}

initCategoryArches(document.querySelector('.category-arches'));

const photos = {
  olive: ['assets/storefront/grace-in-olive.webp', 'Olive dress with puff sleeves', 640, 800],
  blue: ['assets/storefront/ladies-blue-dress.webp', 'Light blue embroidered dress with puff sleeves', 1050, 1313],
  colourblock: ['assets/storefront/collection-women.webp', 'Pink and blue checked dress', 900, 1123],
  tartan: ['assets/storefront/collection-kids.webp', 'Checked party dress with a white-trimmed collar', 900, 1200],
  ivory: ['assets/storefront/ladies-lookbook.webp', 'Ivory one-shoulder dress with a draped waist', 1100, 1467],
  ivoryDetail: ['assets/storefront/ladies-lookbook-ivory-detail.webp', 'Detail of the gathered fabric and draping on the ivory dress', 720, 900],
  powder: ['assets/storefront/arrival-powder-tulle.webp', 'Powder blue tiered tulle dress', 780, 973],
  powderDetail: ['assets/storefront/arrival-powder-tulle-detail.webp', 'Beaded detail on the powder blue tulle dress', 780, 973],
  lilac: ['assets/storefront/arrival-lilac-ruffle.webp', 'Lilac party dress with layers of ruffles', 780, 973],
  lilacDetail: ['assets/storefront/arrival-lilac-ruffle-detail.webp', 'Close-up of the lilac dress ruffles and floral detail', 780, 973],
  saree: ['assets/storefront/moments-runway-saree.webp', 'Cream and gold saree with a magenta blouse', 768, 960],
};

const suppliedPrices = { 'colourblock-gingham-dress': 125 };
const demoPrices = {
  'rose-occasion-dress': 245,
  'striped-georgette-dress': 185,
  'green-bow-dress': 155,
  'gingham-party-dress': 145,
  'ivory-draped-dress': 265,
  'grace-in-olive': 225,
  'blue-embroidered-dress': 185,
  'tartan-party-dress': 155,
  'powder-blue-tulle-dress': 175,
  'lilac-ruffle-dress': 165,
};
const priceFormatter = new Intl.NumberFormat('en-AE', {
  style: 'currency', currency: 'AED', currencyDisplay: 'code', maximumFractionDigits: 0,
});
let priceId = 0;

const featuredProducts = Object.fromEntries(Array.from(document.querySelectorAll('[data-product]'), (card) => [
  card.dataset.product,
  {
    title: card.querySelector('.featured-product-name').textContent,
    photos: Array.from(card.querySelectorAll('.featured-photo'), (image) => [
      image.getAttribute('src'), image.alt, Number(image.getAttribute('width')), Number(image.getAttribute('height')),
    ]),
    next: ['custom', 'Request customisation'],
  },
]));

const girlsProducts = ['tartan-party-dress', 'green-bow-dress', 'gingham-party-dress', 'powder-blue-tulle-dress', 'lilac-ruffle-dress'];
const arrivalProducts = [
  'ivory-draped-dress', 'grace-in-olive', 'powder-blue-tulle-dress', 'tartan-party-dress',
  'rose-occasion-dress', 'colourblock-gingham-dress', 'lilac-ruffle-dress', 'green-bow-dress',
];

const panels = {
  ...featuredProducts,
  'ivory-draped-dress': { title: 'Ivory Draped Dress', photos: [photos.ivoryDetail, photos.ivory], next: ['women-custom', 'Request customisation'] },
  'colourblock-gingham-dress': { title: 'Colourblock Gingham Dress', photos: [photos.colourblock], next: ['women-custom', 'Request customisation'] },
  'grace-in-olive': { title: 'Grace in Olive', photos: [photos.olive], next: ['women-custom', 'Request customisation'] },
  'blue-embroidered-dress': { title: 'Blue Embroidered Dress', photos: [photos.blue], next: ['women-custom', 'Request customisation'] },
  'tartan-party-dress': { title: 'Tartan Party Dress', photos: [photos.tartan], next: ['kids-custom', 'Request customisation'] },
  'powder-blue-tulle-dress': { title: 'Powder Blue Tulle Dress', photos: [photos.powder, photos.powderDetail], next: ['kids-custom', 'Request customisation'] },
  'lilac-ruffle-dress': { title: 'Lilac Ruffle Dress', photos: [photos.lilac, photos.lilacDetail], next: ['kids-custom', 'Request customisation'] },
  'ladies-edit': { title: 'Ladies’ Wear', products: Array.from(document.querySelectorAll('.lookbook-product-button'), (button) => button.dataset.panel) },
  collection: { title: 'Merry & Muse', products: Object.keys(featuredProducts) },
  women: { title: 'Women', products: ['blue-embroidered-dress', 'rose-occasion-dress', 'grace-in-olive', 'colourblock-gingham-dress', 'ivory-draped-dress', 'striped-georgette-dress'] },
  kids: { title: 'Kids’ Wear', products: girlsProducts, next: ['boys', 'Explore boys’ wear'] },
  girls: { title: 'Girls', products: girlsProducts },
  boys: { title: 'Boys under 10', copy: 'Explore custom tailoring for boys under 10.', next: ['kids-custom', 'Request customisation'] },
  custom: { title: 'Custom tailoring', custom: true },
  appointment: { title: 'Request an Appointment' },
  'women-custom': { title: 'Custom tailoring for women', custom: true },
  'kids-custom': { title: 'Custom tailoring for kids', custom: true },
  search: { title: 'Search' },
  bag: { title: 'Shopping bag', copy: 'Your bag is empty.', next: ['collection', 'Explore the collection'] },
  'kids-party-dresses': {
    title: 'Kids’ Party Dresses', products: girlsProducts,
  },
  occasionwear: {
    title: 'Occasionwear', products: ['rose-occasion-dress', 'ivory-draped-dress', 'striped-georgette-dress', 'grace-in-olive'],
  },
  sarees: { title: 'Sarees', photos: [photos.saree], copy: 'Ask the boutique about saree fabrics, colours and blouse options.', custom: true },
  'office-wear': { title: 'Office Wear', copy: 'Tell us what you’re looking for in a work outfit and ask about styles and custom fit.', custom: true },
  'casual-wear': { title: 'Casual Wear', products: ['colourblock-gingham-dress'] },
  'feeding-friendly': { title: 'Feeding-Friendly', copy: 'Ask the boutique about access and closures for a feeding-friendly outfit.', custom: true },
  'summer-style': { title: 'Summer Style', copy: 'Ask about lightweight fabrics and styles for warm weather.', custom: true },
  kaftans: { title: 'Kaftans', copy: 'Ask the boutique about kaftan fabrics, lengths and custom fit.', custom: true },
  'co-ords': { title: 'Co-ords', copy: 'Ask about matching pieces and the options for fit and fabric.', custom: true },
  fabrics: { title: 'Fabrics', copy: 'Ask which fabrics and colours are available for your outfit.', custom: true },
  'hair-accessories': { title: 'Embroidered Hair Accessories', copy: 'Ask about embroidered hair accessories to match your outfit.', custom: true },
};

const categoryAliases = {
  occasionwear: 'occasion wear',
  'feeding-friendly': 'nursing breastfeeding',
  'co-ords': 'coords matching sets',
};
const categoryEntries = Array.from(document.querySelectorAll('#collections [data-panel]'), ({ dataset }) => [
  dataset.panel, [panels[dataset.panel].title, categoryAliases[dataset.panel]].filter(Boolean).join(' '),
]);
const searchEntries = [
  ['collection', 'merry muse collection rose red dress green velvet pink occasion party'],
  ['women', 'women lady ladies olive rose dress occasion party'],
  ['girls', 'girl girls child kids children green velvet pink dress occasion party'],
  ['boys', 'boy boys child kids children under 10'],
  ['custom', 'custom customised customized outfits customise customize customization customisation sizing sizes tailor bespoke'],
  ...categoryEntries,
];

const disclosures = Array.from(document.querySelectorAll('[data-disclosure]'), (group) => {
  const trigger = group.querySelector('[aria-controls]');
  return { group, trigger, menu: document.getElementById(trigger.getAttribute('aria-controls')) };
});

let activeMenu = null;
let panelOpener = null;
let mobileDestination = null;

function setDisclosure(next, restoreFocus = false) {
  const previous = activeMenu;
  if (previous === next) return;

  activeMenu = next;
  if (previous) {
    previous.trigger.setAttribute('aria-expanded', 'false');
    previous.menu.inert = true;
    if (restoreFocus) previous.trigger.focus();
  }
  if (next) {
    next.trigger.setAttribute('aria-expanded', 'true');
    next.menu.inert = false;
  }
}

for (const disclosure of disclosures) {
  const { group, trigger, menu } = disclosure;

  group.addEventListener('pointerenter', (event) => {
    if (!hoverQuery.matches || event.pointerType !== 'mouse') return;
    if (activeMenu?.menu.contains(document.activeElement)) return;
    setDisclosure(disclosure);
  });

  group.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse' && activeMenu === disclosure && !group.contains(document.activeElement)) {
      setDisclosure(null);
    }
  });

  group.addEventListener('focusout', (event) => {
    if (activeMenu === disclosure && !group.contains(event.relatedTarget)) setDisclosure(null);
  });

  trigger.addEventListener('click', () => setDisclosure(activeMenu === disclosure ? null : disclosure));

  trigger.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    setDisclosure(disclosure);
    const items = menu.querySelectorAll('button');
    items[event.key === 'ArrowDown' ? 0 : items.length - 1].focus();
  });
}

document.addEventListener('pointerdown', (event) => {
  if (activeMenu && !activeMenu.group.contains(event.target)) setDisclosure(null);
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !activeMenu) return;
  const restoreFocus = activeMenu.group.contains(document.activeElement);
  setDisclosure(null, restoreFocus);
});

function buttonForPanel(key, text, className) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.panel = key;
  button.className = className;
  button.textContent = text;
  button.setAttribute('aria-haspopup', 'dialog');
  return button;
}

function addCopy(text) {
  const paragraph = document.createElement('p');
  paragraph.className = 'drawer-copy';
  paragraph.textContent = text;
  panelContent.append(paragraph);
}

function panelPhoto([source, description, width, height]) {
  const image = document.createElement('img');
  image.src = source;
  image.alt = description;
  image.width = width;
  image.height = height;
  return image;
}

function renderProductPrice(element, key, button) {
  element.textContent = priceFormatter.format(suppliedPrices[key] ?? demoPrices[key]);
  if (button) {
    element.id = `product-price-${++priceId}`;
    button.setAttribute('aria-describedby', element.id);
  }
}

for (const element of document.querySelectorAll('[data-price-for]')) {
  renderProductPrice(element, element.dataset.priceFor, element.closest('button'));
}

function initArrivals(grid) {
  const controls = document.querySelector('[data-arrival-controls]');
  const previous = controls.querySelector('[data-arrival-previous]');
  const next = controls.querySelector('[data-arrival-next]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  for (const key of arrivalProducts) {
    const product = panels[key];
    const item = document.createElement('li');
    const button = buttonForPanel(key, '', 'featured-product-button');
    button.setAttribute('aria-label', `Quick view: ${product.title}`);

    const media = document.createElement('span');
    media.className = 'featured-product-media';
    product.photos.slice(0, 2).forEach((photo, index) => {
      const image = panelPhoto(photo);
      image.alt = '';
      image.loading = 'lazy';
      image.className = index === 0 ? 'featured-photo' : 'featured-photo featured-photo-secondary';
      media.append(image);
    });
    const quickView = document.createElement('span');
    quickView.className = 'featured-quick-view';
    quickView.textContent = 'Quick View';
    quickView.setAttribute('aria-hidden', 'true');
    media.append(quickView);

    const name = document.createElement('span');
    name.className = 'featured-product-name';
    name.textContent = product.title;
    const price = document.createElement('span');
    price.className = 'product-price';
    renderProductPrice(price, key, button);

    button.append(media, name, price);
    item.append(button);
    grid.append(item);
  }

  function updateArrows() {
    previous.disabled = grid.scrollLeft <= 2;
    next.disabled = grid.scrollLeft + grid.clientWidth >= grid.scrollWidth - 2;
  }

  function moveByCard(direction) {
    const [first, second] = grid.children;
    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    grid.scrollBy({ left: step * direction, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }

  previous.addEventListener('click', () => moveByCard(-1));
  next.addEventListener('click', () => moveByCard(1));
  grid.addEventListener('scroll', updateArrows, { passive: true });
  new ResizeObserver(updateArrows).observe(grid);
  controls.hidden = false;
  updateArrows();
}

initArrivals(document.querySelector('#arrival-products'));

function showPhotos(entries) {
  const gallery = document.createElement('div');
  gallery.className = 'drawer-gallery grid grid-cols-2';
  gallery.append(...entries.map(panelPhoto));
  panelContent.append(gallery);
}

function showCollection(entries) {
  const grid = document.createElement('ul');
  grid.className = 'drawer-collection m-0 grid list-none grid-cols-2 p-0';
  for (const key of entries) {
    const product = panels[key];
    const item = document.createElement('li');
    const button = buttonForPanel(key, product.title, 'drawer-product');
    button.setAttribute('aria-label', product.title);
    const photo = panelPhoto(product.photos[0]);
    photo.alt = '';
    button.prepend(photo);
    const price = document.createElement('span');
    price.className = 'product-price';
    renderProductPrice(price, key, button);
    button.append(price);
    item.append(button);
    grid.append(item);
  }
  panelContent.append(grid);
}

function renderSearch() {
  panelContent.append(document.querySelector('#search-content').content.cloneNode(true));
  const input = document.querySelector('#store-search');
  const results = document.querySelector('#search-results');
  const status = document.querySelector('#search-status');

  const normalizeSearch = (text) => text.toLowerCase().replace(/[’']/g, '').replace(/[-‑]/g, ' ').trim();

  function filterResults() {
    const query = normalizeSearch(input.value);
    const words = query.split(/\s+/);
    const matches = searchEntries.filter(([, terms]) => {
      const searchable = normalizeSearch(terms);
      return words.every((word) => searchable.includes(word));
    });
    results.replaceChildren();
    status.textContent = query ? `${matches.length} ${matches.length === 1 ? 'result' : 'results'}` : '';

    for (const [key] of matches) {
      const item = document.createElement('li');
      item.append(buttonForPanel(key, panels[key].title, 'mobile-row'));
      results.append(item);
    }
    if (matches.length === 0) {
      const item = document.createElement('li');
      item.className = 'drawer-copy';
      item.textContent = 'No matches. Try a different search.';
      results.append(item);
    }
  }

  input.addEventListener('input', filterResults);
  filterResults();
  return input;
}

function renderPanel(key) {
  const panel = panels[key];
  const priced = Object.hasOwn(suppliedPrices, key) || Object.hasOwn(demoPrices, key);
  panelTitle.textContent = panel.title;
  panelContent.replaceChildren();
  contentPanel.classList.toggle('product-detail', priced);
  if (key === 'search') return renderSearch();
  if (key === 'appointment') {
    panelContent.append(appointmentIntro, appointmentForm);
    return panelTitle;
  }

  if (panel.copy) addCopy(panel.copy);
  if (priced) {
    const price = document.createElement('p');
    price.className = 'product-price';
    renderProductPrice(price, key);
    panelContent.append(price);
  }
  if (panel.products) showCollection(panel.products);
  if (panel.photos) showPhotos(panel.photos);
  if (panel.next) panelContent.append(buttonForPanel(...panel.next, 'button button-primary'));
  if (panel.custom) {
    if (!panel.copy) addCopy('Message the boutique to ask about a custom piece. We’ll follow up with you to discuss the design, fabric and measurements.');
    const link = document.createElement('a');
    link.className = 'button button-primary';
    link.href = 'https://www.instagram.com/litwindowstore/';
    link.textContent = 'Contact us on Instagram';
    panelContent.append(link);
  }
  return panelTitle;
}

function openPanel(key, opener) {
  if (!Object.hasOwn(panels, key)) return;

  if (!contentPanel.open) {
    panelOpener = mobileMenu.open ? mobileMenuButton : activeMenu?.menu.contains(opener) ? activeMenu.trigger : opener;
  }
  if (mobileMenu.open) mobileMenu.close();
  setDisclosure(null);

  const focusTarget = renderPanel(key);
  if (!contentPanel.open) contentPanel.showModal();
  contentPanel.scrollTop = 0;
  focusTarget.focus();
}

mobileMenuButton.addEventListener('click', () => {
  mobileMenu.showModal();
  mobileMenuButton.setAttribute('aria-expanded', 'true');
  mobileMenu.querySelector('a[href="#top"]').focus();
});

mobileMenu.addEventListener('close', () => {
  mobileMenuButton.setAttribute('aria-expanded', 'false');
  if (mobileDestination) mobileDestination.focus({ preventScroll: true });
  else if (!contentPanel.open && !desktopQuery.matches) mobileMenuButton.focus();
  mobileDestination = null;
});

contentPanel.addEventListener('close', () => {
  if (contentPanel.open || !panelOpener) return;
  const target = panelOpener.getClientRects().length ? panelOpener : document.querySelector('.brand');
  panelOpener = null;
  if (document.activeElement === document.body || contentPanel.contains(document.activeElement)) {
    target.focus();
  }
});

desktopQuery.addEventListener('change', (event) => {
  if (event.matches && mobileMenu.open) {
    mobileMenu.close();
    document.querySelector('.brand').focus();
  }
  if (!event.matches) setDisclosure(null);
});

document.addEventListener('click', (event) => {
  const panelLink = event.target.closest('[data-panel]');
  if (panelLink) openPanel(panelLink.dataset.panel, panelLink);

  const close = event.target.closest('[data-close]');
  if (close) {
    if (close.matches('a[href="#collections"]')) mobileDestination = document.querySelector('#collections-title');
    close.closest('dialog').close();
  }
});

for (const dialog of [mobileMenu, contentPanel]) {
  let pressedBackdrop = false;
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    dialog.close();
  });
  dialog.addEventListener('pointerdown', (event) => { pressedBackdrop = event.target === dialog; });
  dialog.addEventListener('click', (event) => {
    if (pressedBackdrop && event.target === dialog) dialog.close();
    pressedBackdrop = false;
  });
}
