// State
let cart = [];
let currentUser = null;
let users = [];
let currentCategory = "all";

// Config
const API_URL = "https://comngon-backend.onrender.com/api";

// DOM Elements
const money = (v) => v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "₫";
const productsList = document.getElementById("products-list");
const cartEl = document.getElementById("cart");
const cartItemsEl = document.getElementById("cart-items");
const cartTotalEl = document.getElementById("cart-total");
const cartBadge = document.getElementById("cart-badge");
const authModal = document.getElementById("auth-modal");

// Get all product cards
const allCards = Array.from(document.querySelectorAll(".card"));

// ============================================
// VALIDATION FUNCTIONS
// ============================================

function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

function validatePhone(phone) {
  // Số điện thoại Việt Nam: 0 + (3|5|7|8|9) + 8 số
  const re = /^(0|\+84)(3|5|7|8|9)\d{8}$/;
  return re.test(phone.replace(/\s/g, ""));
}

function validateName(name) {
  return name.trim().length >= 2;
}

function validateAddress(address) {
  return address.trim().length >= 10;
}

function validatePassword(password) {
  // Tối thiểu 6 ký tự, có chữ và số
  const re = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-zĐđÀ-ỹ\d@$!%*#?&]{6,}$/;
  return re.test(password);
}

// Hiển thị lỗi validation
function showFieldError(fieldId, message) {
  const field = document.getElementById(fieldId);
  if (!field) return;

  const existingError = field.parentElement.querySelector(".error-message");

  if (existingError) {
    existingError.textContent = message;
  } else {
    const error = document.createElement("div");
    error.className = "error-message";
    error.textContent = message;
    error.style.color = "#e74c3c";
    error.style.fontSize = "13px";
    error.style.marginTop = "4px";
    field.parentElement.appendChild(error);
  }

  field.style.borderColor = "#e74c3c";
}

function clearFieldError(fieldId) {
  const field = document.getElementById(fieldId);
  if (!field) return;

  const error = field.parentElement.querySelector(".error-message");
  if (error) error.remove();
  field.style.borderColor = "#e8e8e8";
}

// ============================================
// FILTER & DISPLAY PRODUCTS
// ============================================

function filterCategory(category) {
  currentCategory = category;

  // Update active button
  document.querySelectorAll(".category-btn").forEach((btn) => {
    btn.classList.remove("active");
  });
  event.target.classList.add("active");

  // Show/hide cards based on category
  allCards.forEach((card) => {
    const cardCategory = card.getAttribute("data-category");
    if (category === "all" || cardCategory === category) {
      card.style.display = "flex";
    } else {
      card.style.display = "none";
    }
  });
}

// ============================================
// CART FUNCTIONS
// ============================================

function addToCartFromCard(button) {
  if (!currentUser) {
    openAuthModal("login");
    showToast("Vui lòng đăng nhập để thêm món vào giỏ hàng", "error");
    return;
  }

  const card = button.closest(".card");
  const id = parseInt(card.getAttribute("data-id"));
  const name = card.getAttribute("data-name");
  const price = parseInt(card.getAttribute("data-price"));
  const category = card.getAttribute("data-category");
  const img = card.querySelector("img").src;
  const desc = card.querySelector(".meta").textContent;

  const found = cart.find((x) => x.id === id);
  if (found) {
    found.q++;
  } else {
    cart.push({ id, name, price, category, img, desc, q: 1 });
  }

  renderCart();
  updateOrderSummary();
  showCart();
  showToast(`Đã thêm ${name} vào giỏ hàng!`);
}

function removeFromCart(id) {
  const item = cart.find((x) => x.id === id);
  cart = cart.filter((x) => x.id !== id);
  renderCart();
  updateOrderSummary();

  // Keep cart open after removing item
  showCart();

  if (item) showToast(`Đã xóa ${item.name}`, "error");
}

function changeQty(id, delta) {
  const it = cart.find((x) => x.id === id);
  if (!it) return;
  it.q += delta;
  if (it.q < 1) {
    removeFromCart(id);
  } else {
    renderCart();
    updateOrderSummary();
  }

  // Keep cart open
  showCart();
}

function clearCart() {
  if (cart.length === 0) return;
  if (confirm("Bạn có chắc muốn xóa toàn bộ giỏ hàng?")) {
    cart = [];

    // Update cart display first
    renderCart();
    updateOrderSummary();

    // Force hide and reset badge
    const cartBadge = document.getElementById("cart-badge");
    if (cartBadge) {
      cartBadge.classList.add("hidden");
      cartBadge.textContent = "0";
    }

    // Keep cart open to show empty state
    showCart();

    showToast("Đã xóa giỏ hàng", "error");
  }
}

function renderCart() {
  const cartBadge = document.getElementById("cart-badge");

  cartItemsEl.innerHTML = "";
  let total = 0;
  const totalItems = cart.reduce((sum, it) => sum + it.q, 0);

  if (cart.length === 0 || totalItems === 0) {
    cartItemsEl.innerHTML =
      '<div style="color:var(--muted);padding:20px;text-align:center">Giỏ hàng trống</div>';
    if (cartBadge) {
      cartBadge.classList.add("hidden");
      cartBadge.textContent = "0";
    }
    cartTotalEl.textContent = money(0);
    return;
  }

  if (cartBadge) {
    cartBadge.classList.remove("hidden");
    cartBadge.textContent = totalItems;
  }

  cart.forEach((it) => {
    total += it.price * it.q;
    const div = document.createElement("div");
    div.className = "item";
    div.innerHTML = `
      <div style="flex:1">
        <div style="font-weight:600">${it.name}</div>
        <div style="color:var(--muted);font-size:13px;margin-top:4px">${money(
          it.price
        )} × ${it.q} = ${money(it.price * it.q)}</div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px">
        <div class="qty-controls">
          <button class="qty-btn" onclick="changeQty(${
            it.id
          },-1)" aria-label="Giảm số lượng">−</button>
          <span style="min-width:24px;text-align:center;font-weight:600">${
            it.q
          }</span>
          <button class="qty-btn" onclick="changeQty(${
            it.id
          },1)" aria-label="Tăng số lượng">+</button>
        </div>
        <button class="remove-btn" onclick="removeFromCart(${
          it.id
        })" aria-label="Xóa món">Xóa</button>
      </div>`;
    cartItemsEl.appendChild(div);
  });
  cartTotalEl.textContent = money(total);
}

function showCart() {
  cartEl.classList.remove("hidden");
}

function closeCart() {
  cartEl.classList.add("hidden");
}

// ============================================
// AUTH FUNCTIONS
// ============================================

function openAuthModal(tab = "login") {
  authModal.classList.add("active");
  switchAuthTab(tab);
}

function closeAuthModal() {
  authModal.classList.remove("active");
}

function switchAuthTab(tab) {
  const tabs = document.querySelectorAll(".auth-tab");
  const forms = document.querySelectorAll(".auth-form");

  tabs.forEach((t) => {
    if (t.textContent.toLowerCase().includes(tab)) {
      t.classList.add("active");
    } else {
      t.classList.remove("active");
    }
  });

  forms.forEach((f) => {
    if (f.id.includes(tab)) {
      f.classList.add("active");
    } else {
      f.classList.remove("active");
    }
  });
}

function toggleUserMenu() {
  document.getElementById("user-dropdown").classList.toggle("active");
}

function updateUIForAuth() {
  const guestNav = document.getElementById("guest-nav");
  const userNav = document.getElementById("user-nav");
  const userAvatar = document.getElementById("user-avatar");
  const cartIcon = document.getElementById("cart-icon");

  if (currentUser) {
    guestNav.classList.add("hidden");
    userNav.classList.remove("hidden");
    cartIcon.classList.remove("hidden");
    userAvatar.textContent = currentUser.name.charAt(0).toUpperCase();
    prefillOrderForm();
  } else {
    guestNav.classList.remove("hidden");
    userNav.classList.add("hidden");
    cartIcon.classList.add("hidden");
  }
}

function prefillOrderForm() {
  if (currentUser) {
    document.getElementById("name").value = currentUser.name;
    document.getElementById("phone").value = currentUser.phone || "";
    document.getElementById("address").value = currentUser.address || "";
  }
}

function logout() {
  if (confirm("Bạn có chắc muốn đăng xuất?")) {
    currentUser = null;
    localStorage.removeItem("token");
    updateUIForAuth();
    showToast("Đã đăng xuất thành công");
    document.getElementById("user-dropdown").classList.remove("active");
  }
}

function viewProfile() {
  showToast("Tính năng đang phát triển");
  document.getElementById("user-dropdown").classList.remove("active");
}

function viewOrders() {
  showToast("Tính năng đang phát triển");
  document.getElementById("user-dropdown").classList.remove("active");
}

function loginWithGoogle() {
  showToast("Tính năng đăng nhập Google đang được phát triển");
}

function loginWithFacebook() {
  showToast("Tính năng đăng nhập Facebook đang được phát triển");
}

// ============================================
// REGISTER FORM - WITH VALIDATION
// ============================================

document
  .getElementById("register-form")
  .addEventListener("submit", async (e) => {
    e.preventDefault();

    // Clear all previous errors
    [
      "register-name",
      "register-email",
      "register-phone",
      "register-password",
      "register-confirm",
    ].forEach(clearFieldError);

    const name = document.getElementById("register-name").value.trim();
    const email = document.getElementById("register-email").value.trim();
    const phone = document.getElementById("register-phone").value.trim();
    const password = document.getElementById("register-password").value;
    const confirm = document.getElementById("register-confirm").value;

    let isValid = true;

    // Validate name
    if (!validateName(name)) {
      showFieldError("register-name", "Tên phải có ít nhất 2 ký tự");
      isValid = false;
    }

    // Validate email
    if (!validateEmail(email)) {
      showFieldError("register-email", "Email không hợp lệ");
      isValid = false;
    }

    // Validate phone
    if (!validatePhone(phone)) {
      showFieldError(
        "register-phone",
        "Số điện thoại không hợp lệ (10 số, bắt đầu bằng 03/05/07/08/09)"
      );
      isValid = false;
    }

    // Validate password
    if (!validatePassword(password)) {
      showFieldError(
        "register-password",
        "Mật khẩu phải có ít nhất 6 ký tự, bao gồm chữ và số"
      );
      isValid = false;
    }

    // Validate confirm password
    if (password !== confirm) {
      showFieldError("register-confirm", "Mật khẩu xác nhận không khớp");
      isValid = false;
    }

    if (!isValid) {
      showToast("Vui lòng kiểm tra lại thông tin!", "error");
      return;
    }

    // Gửi lên server
    try {
      const response = await fetch(`${API_URL}/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, email, phone, password }),
      });

      const data = await response.json();

      if (response.ok) {
        currentUser = data.user;
        localStorage.setItem("token", data.token);
        updateUIForAuth();
        closeAuthModal();
        showToast(`Đăng ký thành công! Chào mừng ${name}!`);
        document.getElementById("register-form").reset();
      } else {
        showToast(data.message || "Đăng ký thất bại!", "error");
      }
    } catch (error) {
      console.error("Error:", error);
      showToast(
        "Không thể kết nối đến server! Vui lòng kiểm tra backend đang chạy.",
        "error"
      );
    }
  });

// ============================================
// LOGIN FORM - WITH VALIDATION
// ============================================

document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  clearFieldError("login-email");
  clearFieldError("login-password");

  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;

  let isValid = true;

  if (!email) {
    showFieldError("login-email", "Vui lòng nhập email hoặc số điện thoại");
    isValid = false;
  }

  if (!password) {
    showFieldError("login-password", "Vui lòng nhập mật khẩu");
    isValid = false;
  }

  if (!isValid) return;

  try {
    const response = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (response.ok) {
      currentUser = data.user;
      localStorage.setItem("token", data.token);
      updateUIForAuth();
      closeAuthModal();
      showToast(`Chào mừng ${data.user.name}!`);
      document.getElementById("login-form").reset();
    } else {
      showToast(data.message || "Email/SĐT hoặc mật khẩu không đúng!", "error");
    }
  } catch (error) {
    console.error("Error:", error);
    showToast(
      "Không thể kết nối đến server! Vui lòng kiểm tra backend đang chạy.",
      "error"
    );
  }
});

// ============================================
// ORDER FORM - WITH VALIDATION
// ============================================

document
  .getElementById("order-form")
  .addEventListener("submit", async function (e) {
    e.preventDefault();

    // Clear errors
    ["name", "phone", "address"].forEach(clearFieldError);

    if (!currentUser) {
      openAuthModal("login");
      showToast("Vui lòng đăng nhập để đặt hàng!", "error");
      return;
    }

    if (cart.length === 0) {
      showToast("Giỏ hàng trống! Vui lòng thêm món trước khi đặt.", "error");
      scrollToSection("menu");
      return;
    }

    const name = document.getElementById("name").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const address = document.getElementById("address").value.trim();
    const note = document.getElementById("note").value.trim();

    let isValid = true;

    // Validate name
    if (!validateName(name)) {
      showFieldError("name", "Tên phải có ít nhất 2 ký tự");
      isValid = false;
    }

    // Validate phone
    if (!validatePhone(phone)) {
      showFieldError(
        "phone",
        "Số điện thoại không hợp lệ (10 số, bắt đầu bằng 03/05/07/08/09)"
      );
      isValid = false;
    }

    // Validate address
    if (!validateAddress(address)) {
      showFieldError("address", "Địa chỉ phải có ít nhất 10 ký tự");
      isValid = false;
    }

    if (!isValid) {
      showToast("Vui lòng kiểm tra lại thông tin!", "error");
      return;
    }

    const order = {
      userId: currentUser.id,
      name,
      phone,
      address,
      note,
      items: cart.map((item) => ({
        productId: item.id,
        name: item.name,
        price: item.price,
        quantity: item.q,
      })),
      total: cart.reduce((s, i) => s + i.price * i.q, 0),
    };

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(order),
      });

      const data = await response.json();

      if (response.ok) {
        showToast(`✅ Đặt hàng thành công! Mã đơn: #${data.orderId}`);

        // Clear cart completely
        cart = [];

        // Update cart display
        renderCart();
        updateOrderSummary();

        // Force hide badge
        const cartBadge = document.getElementById("cart-badge");
        if (cartBadge) {
          cartBadge.classList.add("hidden");
          cartBadge.textContent = "0";
        }

        // Reset form and close cart
        this.reset();
        closeCart();

        setTimeout(() => {
          scrollToTop();
        }, 1500);
      } else {
        showToast(data.message || "Đặt hàng thất bại!", "error");
      }
    } catch (error) {
      console.error("Error:", error);
      showToast(
        "Không thể kết nối đến server! Vui lòng kiểm tra backend đang chạy.",
        "error"
      );
    }
  });

// ============================================
// UTILITY FUNCTIONS
// ============================================

function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = "slideIn 0.3s ease-out reverse";
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

function scrollToSection(id) {
  document.getElementById(id).scrollIntoView({ behavior: "smooth" });
  document.getElementById("nav-links").classList.remove("active");
  if (id === "contact") {
    showCart();
    updateOrderSummary();
  }
}

function updateOrderSummary() {
  const summarySection = document.getElementById("order-summary-section");
  const summaryItems = document.getElementById("order-summary-items");
  const summaryTotal = document.getElementById("order-summary-total");

  if (cart.length === 0) {
    summarySection.style.display = "none";
    return;
  }

  summarySection.style.display = "block";
  summaryItems.innerHTML = "";
  let total = 0;

  cart.forEach((item) => {
    total += item.price * item.q;
    const div = document.createElement("div");
    div.className = "order-summary-item";

    let categoryLabel = "";
    if (item.category === "com") categoryLabel = "🍚";
    else if (item.category === "mi") categoryLabel = "🍜";
    else if (item.category === "drink") categoryLabel = "🥤";

    div.innerHTML = `
      <div class="order-item-info">
        <div class="order-item-name">${categoryLabel} ${item.name}</div>
        <div class="order-item-details">${money(item.price)} × ${item.q}</div>
      </div>
      <div style="font-weight: 700; color: var(--accent)">${money(
        item.price * item.q
      )}</div>
    `;
    summaryItems.appendChild(div);
  });

  summaryTotal.textContent = money(total);
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ============================================
// EVENT LISTENERS
// ============================================

document.getElementById("cart-icon")?.addEventListener("click", () => {
  cartEl.classList.toggle("hidden");
});

document.getElementById("menu-toggle").addEventListener("click", () => {
  const links = document.getElementById("nav-links");
  links.classList.toggle("active");
});

authModal.addEventListener("click", (e) => {
  if (e.target === authModal) {
    closeAuthModal();
  }
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".user-menu")) {
    document.getElementById("user-dropdown").classList.remove("active");
  }

  const cartIcon = document.getElementById("cart-icon");
  const isCartButton =
    e.target.closest(".qty-btn") || e.target.closest(".remove-btn");

  if (
    !cartEl.contains(e.target) &&
    !cartIcon?.contains(e.target) &&
    !cartEl.classList.contains("hidden") &&
    !isCartButton
  ) {
    const clickedProduct = e.target.closest(".card");
    if (!clickedProduct) {
      closeCart();
    }
  }
});

// Navbar scroll effect
window.addEventListener("scroll", () => {
  const navbar = document.getElementById("navbar");
  if (window.scrollY > 50) {
    navbar.classList.add("scrolled");
  } else {
    navbar.classList.remove("scrolled");
  }
});

// ============================================
// INITIALIZE
// ============================================

// Check if user is logged in (from token)
window.addEventListener("load", () => {
  const token = localStorage.getItem("token");
  if (token) {
    // TODO: Verify token with backend and get user data
    // For now, we'll just clear it if it exists
    // In production, you should validate the token
  }

  renderCart();
  updateUIForAuth();
  updateOrderSummary();
});
