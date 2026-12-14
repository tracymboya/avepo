// Safely convert values into text before displaying them.
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (character) {
        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return characters[character];
    });
}


// Format prices in Kenyan Shillings.
function formatPrice(price) {
    const amount = Number(price);

    if (Number.isNaN(amount)) {
        return "KSh " + price;
    }

    return "KSh " + amount.toLocaleString("en-KE");
}


// Read JSON responses safely.
async function readResponse(response) {
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Something went wrong.");
    }

    return result;
}


/* =====================================================
   2. USER SESSION AND LOGIN PROTECTION
   ===================================================== */

// Check whether a user is logged in.
async function checkUserSession() {
    try {
        const response = await fetch("check_session.php", {
            cache: "no-store"
        });

        return await readResponse(response);

    } catch (error) {
        console.error("Session check failed:", error);

        return {
            success: false,
            logged_in: false,
            user: null
        };
    }
}


// Require a user to log in before opening protected pages.
async function requireLogin(requiredRole = null) {
    const result = await checkUserSession();

    if (!result.success || !result.logged_in) {
        alert("Please log in or create an account to continue.");

        window.location.href = "login.html";

        return false;
    }

    if (requiredRole) {
        const userRole = result.user?.role;

        if (userRole !== requiredRole) {
            if (userRole === "farmer") {
                window.location.href = "dashboard.html";
            } else {
                window.location.href = "marketplace.html";
            }

            return false;
        }
    }

    return true;
}


/* =====================================================
   3. LOGOUT
   ===================================================== */

async function logoutUser() {
    const confirmLogout = confirm(
        "Are you sure you want to log out?"
    );

    if (!confirmLogout) {
        return;
    }

    try {
        const response = await fetch("logout.php", {
            cache: "no-store"
        });

        const result = await readResponse(response);

        if (result.success) {
            alert("You have logged out successfully.");

            window.location.replace("index.html");
        } else {
            alert(result.message || "Could not log out.");
        }

    } catch (error) {
        console.error("Logout error:", error);

        alert("Something went wrong while logging out.");
    }
}


/* =====================================================
   4. LOGIN FORM
   ===================================================== */

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const message = document.getElementById("loginMessage");
        const button = document.getElementById("loginButton");

        const formData = new FormData(loginForm);

        if (message) {
            message.textContent = "Logging in...";
        }

        if (button) {
            button.disabled = true;
        }

        try {
            const response = await fetch("login.php", {
                method: "POST",
                body: formData
            });

            const result = await readResponse(response);

            if (result.success) {
                if (message) {
                    message.textContent = "Login successful!";
                }

                if (result.user?.role === "farmer") {
                    window.location.href = "dashboard.html";
                } else {
                    window.location.href = "marketplace.html";
                }

            } else {
                if (message) {
                    message.textContent =
                        result.message || "Login failed.";
                }
            }

        } catch (error) {
            console.error("Login error:", error);

            if (message) {
                message.textContent =
                    "Unable to connect. Please try again.";
            }

        } finally {
            if (button) {
                button.disabled = false;
            }
        }
    });
}


/* =====================================================
   5. REGISTRATION FORM
   ===================================================== */

const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const message = document.getElementById("registerMessage");
        const button = document.getElementById("registerButton");

        const formData = new FormData(registerForm);

        if (message) {
            message.textContent = "Creating your account...";
        }

        if (button) {
            button.disabled = true;
        }

        try {
            const response = await fetch("register.php", {
                method: "POST",
                body: formData
            });

            const result = await readResponse(response);

            if (message) {
                message.textContent =
                    result.message || "Registration completed.";
            }

            if (result.success) {
                registerForm.reset();

                setTimeout(function () {
                    window.location.href = "login.html";
                }, 1500);
            }

        } catch (error) {
            console.error("Registration error:", error);

            if (message) {
                message.textContent =
                    "Unable to register. Please try again.";
            }

        } finally {
            if (button) {
                button.disabled = false;
            }
        }
    });
}


/* =====================================================
   6. FARMER DASHBOARD
   ===================================================== */

const farmerProducts = document.getElementById("farmerProducts");

if (farmerProducts) {
    checkFarmerDashboard();
}


// Check that the logged-in user is a farmer.
async function checkFarmerDashboard() {
    const allowed = await requireLogin("farmer");

    if (allowed) {
        loadFarmerProducts();
    }
}


// Load products belonging to the logged-in farmer.
async function loadFarmerProducts() {
    const container = document.getElementById("farmerProducts");
    const totalProducts = document.getElementById("totalProducts");
    const message = document.getElementById("dashboardMessage");

    if (!container) {
        return;
    }

    try {
        const response = await fetch("get_farmer_products.php", {
            cache: "no-store"
        });

        const result = await readResponse(response);

        if (!result.success) {
            container.innerHTML =
                "<p>Please log in as a farmer.</p>";

            if (message) {
                message.textContent = result.message || "";
            }

            return;
        }

        const products = Array.isArray(result.products)
            ? result.products
            : [];

        if (totalProducts) {
            totalProducts.textContent = products.length;
        }

        if (products.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class='bx bx-package'></i>

                    <h3>No Products Yet</h3>

                    <p>You have not uploaded any products.</p>

                    <a href="add_product.html" class="btn primary-btn">
                        Add Your First Product
                    </a>
                </div>
            `;

            return;
        }

        container.innerHTML = "";

        products.forEach(function (product) {
            const card = document.createElement("article");

            card.className = "farmer-product-card";

            card.innerHTML = `
                <img
                    src="${escapeHTML(product.image)}"
                    alt="${escapeHTML(product.name)}"
                >

                <div class="farmer-product-info">

                    <h3>${escapeHTML(product.name)}</h3>

                    <p class="product-price">
                        ${formatPrice(product.price)}
                    </p>

                    <p>
                        Quantity: ${escapeHTML(product.quantity)}
                    </p>

                    <p>
                        Location: ${escapeHTML(product.location)}
                    </p>

                    <button
                        type="button"
                        class="btn delete-btn"
                        onclick="deleteProduct(${Number(product.id)})"
                    >
                        <i class='bx bx-trash'></i>
                        Delete
                    </button>

                </div>
            `;

            container.appendChild(card);
        });

    } catch (error) {
        console.error("Farmer products error:", error);

        container.innerHTML =
            "<p>Could not load your products. Please refresh the page.</p>";
    }
}


/* =====================================================
   7. DELETE PRODUCT
   ===================================================== */

async function deleteProduct(productId) {
    const confirmation = confirm(
        "Are you sure you want to delete this product?"
    );

    if (!confirmation) {
        return;
    }

    const formData = new FormData();

    formData.append("product_id", productId);

    try {
        const response = await fetch("delete_product.php", {
            method: "POST",
            body: formData
        });

        const result = await readResponse(response);

        alert(result.message || "Request completed.");

        if (result.success) {
            loadFarmerProducts();
        }

    } catch (error) {
        console.error("Delete product error:", error);

        alert("Could not delete the product. Please try again.");
    }
}

/* ==========================================
   8. PRODUCT IMAGE PREVIEW
   ========================================== */

const productImageInput =
    document.getElementById("productImage");

if (productImageInput) {

    productImageInput.addEventListener("change", function () {

        const file = this.files[0];

        const preview =
            document.getElementById("previewImage");

        const previewContainer =
            document.getElementById("imagePreview");

        if (file) {

            preview.src = URL.createObjectURL(file);

            previewContainer.style.display = "block";

        } else {

            preview.src = "";

            previewContainer.style.display = "none";

        }

    });

}


/* ==========================================
   9. MARKETPLACE ACCESS
   ========================================== */

// Marketplace browsing requires an account.
const productGrid = document.getElementById("productGrid");

if (productGrid) {

    checkMarketplaceAccess();

}


async function checkMarketplaceAccess() {

    const allowed = await requireLogin();

    if (allowed) {

        loadMarketplaceProducts();

    }

}


/* ==========================================
   10. LOAD FARMER PRODUCTS
   ========================================== */

async function loadMarketplaceProducts() {

    const loading =
        document.getElementById("loadingProducts");

    const message =
        document.getElementById("marketplaceMessage");

    try {

        const response = await fetch("get_all_products.php", {
            cache: "no-store"
        });

        const result = await response.json();

        if (!result.success) {

            if (message) {

                message.textContent = result.message;

            }

            return;
        }

        result.products.forEach(function (product) {

            const card = document.createElement("article");

            card.className =
                "product-card database-product";

            card.dataset.name =
                product.name.toLowerCase();

            card.innerHTML = `
                <img src="${escapeHTML(product.image)}"
                     alt="${escapeHTML(product.name)}">

                <div class="product-info">

                    <span class="product-category">
                        Farmer Product
                    </span>

                    <h3>${escapeHTML(product.name)}</h3>

                    <p class="product-price">
                        KSh ${Number(product.price).toLocaleString()}
                    </p>

                    <p>${escapeHTML(product.location)}</p>

                    <a href="product-details.html?uploaded=${encodeURIComponent(product.id)}"
                       class="btn product-btn">
                        View Details
                    </a>

                </div>
            `;

            productGrid.appendChild(card);

        });

        if (loading) {

            loading.textContent = "";

        }

        applyProductSearch();

    } catch (error) {

        if (loading) {

            loading.textContent =
                "Could not load farmer products.";

        }

    }

}


/* ==========================================
   11. MARKETPLACE SEARCH
   ========================================== */

const productSearch =
    document.getElementById("productSearch");

if (productSearch) {

    productSearch.addEventListener("input", applyProductSearch);

}


function applyProductSearch() {

    const searchInput =
        document.getElementById("productSearch");

    if (!searchInput) {
        return;
    }

    const searchTerm =
        searchInput.value.toLowerCase().trim();

    const cards =
        document.querySelectorAll(".product-card");

    let visibleCount = 0;

    cards.forEach(function (card) {

        const productName =
            card.dataset.name || "";

        if (productName.includes(searchTerm)) {

            card.style.display = "";

            visibleCount++;

        } else {

            card.style.display = "none";

        }

    });

    const noResults =
        document.getElementById("noResults");

    if (noResults) {

        noResults.style.display =
            visibleCount === 0 ? "block" : "none";

    }

}



const sampleProducts = {

    tomatoes: {

        name: "Fresh Tomatoes",
        category: "Vegetables",
        image: "images/tomatoes.jpg",

        description:
            "Fresh, ripe tomatoes suitable for household use, markets and restaurants.",

        price: "KSh 80 ",
        quantity: "per 50 kg ",
        location: "Ugunja, Siaya County",
        farmer: "Mary Achieng"

    },

    kales: {

        name: "Sukuma Wiki",
        category: "Vegetables",
        image: "images/kales.jpg",

        description:
            "Freshly harvested sukuma wiki suitable for household and retail buyers.",

        price: "KSh 30 ",
        quantity: "per bunch",
        location: "Yala, Siaya County",
        farmer: "Peter Otieno"

    },

    onions: {

        name: "Fresh Onions",
        category: "Vegetables",
        image: "images/onions.jpg",

        description:
            "Dry onions suitable for cooking and resale.",

        price: "KSh 120 ",
        quantity: "per kg",
        location: "Siaya Town, Siaya County",
        farmer: "Grace Adhiambo"

    },

    bananas: {

        name: "Fresh Bananas",
        category: "Fruits",
        image: "images/bananas.jpg",

        description:
            "Fresh bananas suitable for eating, retail and local markets.",

        price: "KSh 100 ",
        quantity: "per bunch",
        location: "Bondo, Siaya County",
        farmer: "James Ouma"

    },

    potatoes: {

        name: "Potatoes",
        category: "Cereals and Tubers",
        image: "images/Potatoes.jpg",

        description:
            "Farm potatoes suitable for home cooking and commercial buyers.",

        price: "KSh 90 ",
        quantity: "per kg",
        location: "Ugenya, Siaya County",
        farmer: "Anne Akoth"

    },

    grapes: {

        name: "Fresh Grapes",
        category: "Fruits",
        image: "images/grapes.jpg",

        description:
            "Fresh grapes for household consumption and fruit sellers.",

        price: "KSh 250",
        quantity: "per kg",
        location: "Alego Usonga, Siaya County",
        farmer: "David Ochieng"

    },

    beans: {

        name: "Dry Beans",
        category: "Cereals and Legumes",
        image: "images/beans.jpg",

        description:
            "Dry beans suitable for household cooking and wholesale buyers.",

        price: "KSh 150 ",
        quantity: "per kg",
        location: "Gem, Siaya County",
        farmer: "Susan Atieno"

    },

    livestock: {

        name: "Livestock",
        category: "Livestock",
        image: "images/livestock.jpg",

        description:
            "Livestock listing. Buyers should confirm animal type, age and availability.",

        price: "Contact farmer for price",
        quantity: "Availability to be confirmed",
        location: "Rarieda, Siaya County",
        farmer: "Michael Odhiambo"

    },

    poultry: {

        name: "Farm Poultry",
        category: "Poultry",
        image: "images/Poultry.jpg",

        description:
            "Poultry listing. Buyers should confirm bird type, quantity and availability.",

        price: "KSh 800 ",
        quantity: "per chicken",
        location: "Ugunja, Siaya County",
        farmer: "Lucy Anyango"

    }

};


/* ==========================================
   13. PRODUCT DETAILS ACCESS
   ========================================== */

const productDetails =
    document.getElementById("productDetails");

if (productDetails) {

    checkProductDetailsAccess();

}


async function checkProductDetailsAccess() {

    const allowed = await requireLogin();

    if (allowed) {

        loadProductDetails();

    }

}


/* ==========================================
   14. LOAD PRODUCT DETAILS
   ========================================== */

async function loadProductDetails() {

    const params =
        new URLSearchParams(window.location.search);

    const uploadedId =
        params.get("uploaded");

    const sampleProduct =
        params.get("product");

    const message =
        document.getElementById("detailsMessage");


    // Load a product uploaded by a registered farmer.
    if (uploadedId) {

        try {

            const response = await fetch(
                "get_product_details.php?id=" +
                encodeURIComponent(uploadedId)
            );

            const result = await response.json();

            if (result.success) {

                const product = result.product;

                showProductDetails({

                    name: product.name,

                    price:
                        "KSh " +
                        Number(product.price).toLocaleString(),

                    quantity: product.quantity,

                    location: product.location,

                    farmer: product.farmer_name,

                    phone: product.phone,

                    description: product.description,

                    image: product.image,

                    category: "Farmer Product",

                    isDemo: false

                });

            } else {
                                message.textContent = result.message;

            }

        } catch (error) {

            message.textContent =
                "Could not load product details.";

        }

        return;

    }


    // Load a marketplace example product.
    const product = sampleProducts[sampleProduct];

    if (product) {

        showProductDetails({

            name: product.name,

            category: product.category,

            image: product.image,

            description: product.description,

            price: product.price,

            quantity: product.quantity,

            location: product.location,

            farmer: product.farmer,

            phone: "",

            isDemo: true

        });

    } else {

        message.textContent = "Product not found.";

    }

}


/* ==========================================
   15. SHOW PRODUCT DETAILS
   ========================================== */

function showProductDetails(product) {

    const message =
        document.getElementById("detailsMessage");

    const details =
        document.getElementById("productDetails");

    const detailImage =
        document.getElementById("detailImage");

    const detailName =
        document.getElementById("detailName");

    const detailPrice =
        document.getElementById("detailPrice");

    const detailCategory =
        document.getElementById("detailCategory");

    const detailDescription =
        document.getElementById("detailDescription");

    const detailQuantity =
        document.getElementById("detailQuantity");

    const detailLocation =
        document.getElementById("detailLocation");

    const detailFarmer =
        document.getElementById("detailFarmer");

    const detailPhone =
        document.getElementById("detailPhone");


    // Display the product information.
    detailImage.src = product.image;

    detailName.textContent = product.name;

    detailPrice.textContent = product.price;

    detailCategory.textContent = product.category;

    detailDescription.textContent = product.description;

    detailQuantity.textContent = product.quantity;

    detailLocation.textContent = product.location;

    detailFarmer.textContent = product.farmer;


    // Get the phone information row.
    const phoneRow = detailPhone.closest("div");

    // Get the contact button.
    const contactButton =
        document.getElementById("contactFarmer");

    // Remove an old WhatsApp button.
    const oldWhatsAppButton =
        document.getElementById("whatsappFarmer");

    if (oldWhatsAppButton) {

        oldWhatsAppButton.remove();

    }


    // Only show contact information when a real phone number exists.
    if (product.phone && product.phone.trim() !== "") {

        detailPhone.textContent = product.phone;

        if (phoneRow) {

            phoneRow.style.display = "flex";

        }

        const digits =
            product.phone.replace(/\D/g, "");

        let internationalNumber = digits;

        // Convert Kenyan phone numbers to international format.
        if (internationalNumber.startsWith("0")) {

            internationalNumber =
                "254" + internationalNumber.substring(1);

        } else if (
            internationalNumber.startsWith("7") ||
            internationalNumber.startsWith("1")
        ) {

            internationalNumber =
                "254" + internationalNumber;

        }


        // Show the phone call button.
        contactButton.href =
            "tel:+" + internationalNumber;

        contactButton.style.display = "inline-flex";

        contactButton.innerHTML =
            "<i class='bx bx-phone-call'></i> Call Farmer";


        // Create the WhatsApp button.
        const whatsappButton =
            document.createElement("a");

        whatsappButton.id = "whatsappFarmer";

        whatsappButton.className =
            "btn primary-btn";

        whatsappButton.href =
            "https://wa.me/" + internationalNumber;

        whatsappButton.target = "_blank";

        whatsappButton.rel = "noopener noreferrer";

        whatsappButton.innerHTML =
            "<i class='bx bxl-whatsapp'></i> WhatsApp Farmer";

        contactButton.insertAdjacentElement(
            "afterend",
            whatsappButton
        );

    } else {

        // Hide the phone row when no number is available.
        if (phoneRow) {

            phoneRow.style.display = "none";

        }

        // Hide the contact button when no number is available.
        contactButton.style.display = "none";

        contactButton.removeAttribute("href");

    }


    // Remove the loading message and display the product.
    message.textContent = "";

    details.style.display = "grid";

}


/* ==========================================
   16. SAFE HTML TEXT
   ========================================== */

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, function (character) {

        const characters = {

            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"

        };

        return characters[character];

    });

}


/* ==========================================
   17. AVEPO MULTILINGUAL SUPPORT
   English, Kiswahili and Dholuo
   ========================================== */

// Remember the selected language in this browser.
const AVEPO_LANGUAGE_KEY = "avepo_language";

// English is the default language.
const avepoTranslations = {

    en: {

        navHome: "Home",
        navMarketplace: "Marketplace",
        navLogin: "Login",
        navGetStarted: "Get Started",

        welcome: "WELCOME TO AVEPO",

        heroTitle: "Fresh From the Farm,",
        heroSubtitle: "Straight to You.",

        heroDescription:
            "Avepo connects farmers directly with buyers, making it easier to discover fresh agricultural products, explore prices and connect with local farmers.",

        exploreMarketplace: "Explore Marketplace",
        joinAvepo: "Join Avepo",

        aboutLabel: "ABOUT AVEPO",
        aboutTitle: "Bringing Farmers and Buyers Closer",

        aboutDescription:
            "We make agricultural marketing easier by creating a direct connection between farmers and customers.",

        freshProduce: "Fresh Produce",

        freshProduceDescription:
            "Discover agricultural products offered directly by farmers.",

        localFarmers: "Find Local Farmers",

        localFarmersDescription:
            "Explore products and connect with farmers in different locations.",

        easyMarketing: "Easy Marketing",

        easyMarketingDescription:
            "Give farmers a convenient platform to showcase and manage their products.",

        exploreLabel: "EXPLORE OUR MARKETPLACE",
        discoverProduce: "Discover Farm Produce",

        discoverDescription:
            "Explore a variety of agricultural products available on Avepo.",

        tomatoes: "Fresh Tomatoes",
        bananas: "Fresh Bananas",
        kales: "Sukuma Wiki",
        onions: "Fresh Onions",

        viewAllProducts: "View All Products",

        communityTitle: "Be Part of the Avepo Community",

        communityDescription:
            "Are you a farmer looking to reach more buyers, or a buyer searching for fresh farm produce? Join Avepo today.",

        createAccount: "Create an Account",

        footerText:
            "© 2026 Avepo. Connecting farmers and buyers."

    },


    sw: {

        navHome: "Nyumbani",
        navMarketplace: "Soko",
        navLogin: "Ingia",
        navGetStarted: "Anza",

        welcome: "KARIBU AVEPO",

        heroTitle: "Mazao Mabichi Kutoka Shambani,",
        heroSubtitle: "Moja kwa Moja Kwako.",

        heroDescription:
            "Avepo huwaunganisha wakulima na wanunuzi moja kwa moja, na kurahisisha upatikanaji wa mazao mapya, kulinganisha bei na kuwasiliana na wakulima wa karibu.",

        exploreMarketplace: "Tembelea Soko",
        joinAvepo: "Jiunge na Avepo",

        aboutLabel: "KUHUSU AVEPO",
        aboutTitle: "Kuwaleta Wakulima na Wanunuzi Pamoja",

        aboutDescription:
            "Tunarahisisha uuzaji wa mazao kwa kuwaunganisha wakulima na wateja moja kwa moja.",

        freshProduce: "Mazao Mabichi",

        freshProduceDescription:
            "Gundua mazao ya kilimo yanayouzwa moja kwa moja na wakulima.",

        localFarmers: "Tafuta Wakulima wa Karibu",

        localFarmersDescription:
            "Chunguza bidhaa na uwasiliane na wakulima katika maeneo mbalimbali.",

        easyMarketing: "Uuzaji Rahisi",

        easyMarketingDescription:
            "Tunawapa wakulima jukwaa rahisi la kuonyesha na kusimamia bidhaa zao.",

        exploreLabel: "TEMBELEA SOKO LETU",
        discoverProduce: "Gundua Mazao ya Shambani",

        discoverDescription:
            "Chunguza aina mbalimbali za mazao ya kilimo yanayopatikana Avepo.",

        tomatoes: "Nyanya Mbichi",
        bananas: "Ndizi Mbichi",
        kales: "Sukuma Wiki",
        onions: "Vitunguu Vibichi",

        viewAllProducts: "Tazama Bidhaa Zote",

        communityTitle: "Kuwa Sehemu ya Jamii ya Avepo",

        communityDescription:
            "Je, wewe ni mkulima unayetaka kuwafikia wanunuzi wengi zaidi, au mnunuzi unayetafuta mazao mabichi? Jiunge na Avepo leo.",

        createAccount: "Fungua Akaunti",

        footerText:
            "© 2026 Avepo. Kuwaunganisha wakulima na wanunuzi."

    },


    luo: {

        navHome: "Dala",
        navMarketplace: "Chiro",
        navLogin: "Donji",
        navGetStarted: "Chakri",

        welcome: "WABIRO E AVEPO",

        heroTitle: "Olemo Manyien koa e puodho,",
        heroSubtitle: "Mondo obed mari.",

        heroDescription:
            "Avepo keto jowuoth puodho gi joma gombo olemo e achiel, mondo yud olemo manyien, nge' welo, kendo mondo obed yot mondo iwuog gi jowuoth puodho machiegni.",

        exploreMarketplace: "Neni Chiro",
        joinAvepo: "Donji e Avepo",

        aboutLabel: "KUOM AVEPO",
        aboutTitle: "Kelo Jowuoth Puodho gi Joma Gombo Olemo Machiegni",

        aboutDescription:
            "Wanyiso yore mayot mar yudo olemo ka waketo jowuoth puodho gi joma gombo olemo e achiel.",

        freshProduce: "Olemo Manyien",

        freshProduceDescription:
            "Neni olemo ma jowuoth puodho chiwo.",

        localFarmers: "Yud Jowuoth Puodho Machiegni",

        localFarmersDescription:
            "Neni olemo kendo iwuog gi jowuoth puodho e mier mopogore.",

        easyMarketing: "Yore Mayot mar Chiro",

        easyMarketingDescription:
            "Miyo jowuoth puodho yore mayot mar nyiso kendo rito olemo margi.",

        exploreLabel: "NENI CHIRO WA",
        discoverProduce: "Neni Olemo moa e Puodho",

        discoverDescription:
            "Neni olemo mopogore ma iyudo e Avepo.",

        tomatoes: "Nyanya Manyien",
        bananas: "Banana Manyien",
        kales: "Sukuma Wiki",
        onions: "Kitung Manyien",

        viewAllProducts: "Neni Olemo Duto",

        communityTitle: "Bed Achiel E Jomoko mar Avepo",

        communityDescription:
            "In jowuoth puodho ma idwaro yudo joma biro ng'iewo, kata in ng'iewo ma idwaro olemo manyien? Donji e Avepo kawuono.",

        createAccount: "Yie Akaunti",

        footerText:
            "© 2026 Avepo. Kelo jowuoth puodho gi joma ng'iewo e achiel."

    }

};


// Apply translations to every element marked with data-i18n.
function applyAvepoLanguage(language) {

    const selectedLanguage =
        avepoTranslations[language] ? language : "en";

    document.documentElement.lang = selectedLanguage;

    document.querySelectorAll("[data-i18n]").forEach(function (element) {

        const translationKey =
            element.getAttribute("data-i18n");

        const translatedText =
            avepoTranslations[selectedLanguage][translationKey];

        if (translatedText !== undefined) {

            element.textContent = translatedText;

        }

    });


    // Keep the language selector in sync on every page.
    const languageSelect =
        document.getElementById("languageSelect");

    if (languageSelect) {

        languageSelect.value = selectedLanguage;

    }

}


// Read the saved language when a page opens.
function initializeAvepoLanguage() {

    let savedLanguage = "en";

    try {

        savedLanguage =
            localStorage.getItem(AVEPO_LANGUAGE_KEY) || "en";

    } catch (error) {

        savedLanguage = "en";

    }


    applyAvepoLanguage(savedLanguage);


    const languageSelect =
        document.getElementById("languageSelect");

    if (languageSelect) {

        languageSelect.addEventListener("change", function () {

            const selectedLanguage = this.value;

            try {

                localStorage.setItem(
                    AVEPO_LANGUAGE_KEY,
                    selectedLanguage
                );

            } catch (error) {

                // The page can still change language if storage is unavailable.

            }

            applyAvepoLanguage(selectedLanguage);

        });

    }

}


// Start the language system after the page HTML is ready.
if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeAvepoLanguage
    );

} else {

    initializeAvepoLanguage();

}