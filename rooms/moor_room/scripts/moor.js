const room = document.getElementById("room");

const moorWind = new Audio("audio/moor-wind.mp3");
moorWind.loop = true;
moorWind.volume = 0.25;

const fireplace = new Audio("audio/fireplace.mp3");
fireplace.loop = true;
fireplace.volume = 0.20;

const ghostSound = new Audio("audio/ghost.mp3");
ghostSound.volume = 0.5;

const collapseSound = new Audio("audio/collapse.mp3");
collapseSound.volume = 0.6;

const discovered = new Set();
const totalDiscoveries = 7;

function recordDiscovery(name) {
    discovered.add(name);
    document.getElementById("discovery-counter").textContent =
        `${discovered.size}/${totalDiscoveries}`;
}

document.addEventListener("click", () => {
    moorWind.play();
    fireplace.play();
}, { once: true });

document.addEventListener("mousemove", (e) => {
    let x = (e.clientX / window.innerWidth - 0.5) * 50;
    let y = (e.clientY / window.innerHeight - 0.5) * 50;

    // room.style.transform = `translate(${x}px, ${y}px)`;
});

function toggleOverlay(id, openDisplay = "block") {
    const overlay = document.getElementById(id);
    overlay.style.display = overlay.style.display === openDisplay ? "none" : openDisplay;
}

function showDresserOverlay() {
    recordDiscovery("dresser");
    toggleOverlay("dresser-overlay");
}

function closeDresserOverlay() {
    document.getElementById("dresser-overlay").style.display = "none";
}

const wardrobeCreak = new Audio("audio/wardrobe-creak.mp3");
const wardrobeFrames = new Image();
wardrobeFrames.src = "images/wardrobe-frames.webp";
let wardrobeAnimation = 0;
function drawWardrobeFrame(index) {
    const canvas = document.getElementById("wardrobe-canvas");
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(wardrobeFrames, (index % 7) * 366, Math.floor(index / 7) * 540, 366, 540, 0, 0, 366, 540);

    // Cover the premature view of the chamber on the hinge side.
    // Reuse the closed wardrobe's side panel from frame zero.
    const hingeWidths = [0, 0, 0, 0, 60, 60, 60, 60, 60, 60, 60,
        60, 60, 60, 60, 58, 54, 49, 43, 32, 18, 8, 0];
    const width = hingeWidths[index] || 0;
    if (width > 0) {
        ctx.drawImage(wardrobeFrames, 120, 55, width, 400,
            120, 55, width, 400);
    }

}
function showWardrobeOverlay() {
    const wrapper = document.querySelector(".room-wrapper");
    if (wrapper.classList.contains("portal-active")) return;
    if (wrapper.classList.contains("wardrobe-open")) { closeWardrobeOverlay(); return; }
    if (!wardrobeFrames.complete || !wardrobeFrames.naturalWidth) return;
    recordDiscovery("wardrobe");
    drawWardrobeFrame(0);
    wrapper.classList.add("wardrobe-open");
    document.querySelector(".hotspot-wardrobe").setAttribute("aria-expanded", "true");
    wardrobeCreak.currentTime = 0;
    wardrobeCreak.play().catch(() => {});
    const start = performance.now();
    function tick(now) {
        const frame = Math.min(36, Math.floor((now-start)/3000*36));
        drawWardrobeFrame(frame);
        if (frame < 36) wardrobeAnimation = requestAnimationFrame(tick);
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) drawWardrobeFrame(36);
    else wardrobeAnimation = requestAnimationFrame(tick);
}
function closeWardrobeOverlay() {
    cancelAnimationFrame(wardrobeAnimation);
    wardrobeCreak.pause();
    wardrobeCreak.currentTime = 0;
    document.querySelector(".room-wrapper").classList.remove("wardrobe-open");
    document.querySelector(".hotspot-wardrobe").setAttribute("aria-expanded", "false");
}

let washstandTimer;

function showWashstandAnimation() {
    recordDiscovery("washstand");
    const basin = document.getElementById("basin-animation");

    if (basin.style.display === "block") {
        closeWashstandAnimation();
        return;
    }

    clearTimeout(washstandTimer);

    const originalSource = basin.src.split("?")[0];

    basin.src = originalSource + "?restart=" + Date.now();
    basin.style.display = "block";

    setTimeout(showMirrorGlint, 3500);

    washstandTimer = setTimeout(() => {
        basin.style.display = "none";
    }, 5000);
}

function closeWashstandAnimation() {
    clearTimeout(washstandTimer);
    document.getElementById("basin-animation").style.display = "none";
}

function showMirrorGlint() {
    const glint = document.getElementById("mirror-glint");

    glint.classList.remove("show-mirror-glint");

    void glint.offsetWidth;

    glint.classList.add("show-mirror-glint");
}

function showBedOverlay() {
    recordDiscovery("bed");

    const overlay = document.getElementById("bed-overlay");
    const carving = document.getElementById("bed-carving");

    carving.classList.remove("reveal-carving");
    overlay.style.display = "block";

    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            carving.classList.add("reveal-carving");
        });
    });
}

function closeBedOverlay() {
    document.getElementById("bed-overlay").style.display = "none";
}

function showGhostHand() {
    recordDiscovery("ghost-hand");

    const hand = document.getElementById("ghost-hand-wrap");
    const audio = document.getElementById("let-me-in-audio");

    hand.classList.remove("animate-hand");
    void hand.offsetWidth;
    hand.classList.add("animate-hand");

    audio.currentTime = 0;
    audio.play();
}

function showBookOverlay() {
    recordDiscovery("book");
    toggleOverlay("book-overlay", "flex");
}

function closeBookOverlay() {
    document.getElementById("book-overlay").style.display = "none";
}

function showMirrorShadow() {
    recordDiscovery("mirror");

    const shadow = document.getElementById("mirror-shadow");

    shadow.classList.remove("show-shadow");

    void shadow.offsetWidth;

    ghostSound.currentTime = 0;
    ghostSound.play();

    shadow.classList.add("show-shadow");
}

function openFireplacePortal() {
    if (discovered.size < totalDiscoveries) {
        return;
    }

    if (document.querySelector(".room-wrapper").classList.contains("portal-active")) return;
    closeWardrobeOverlay();


    const wrapper = document.querySelector(".room-wrapper");
    const room = document.getElementById("room");

    document.onmousemove = null;
    room.style.transform = "";

    document.body.classList.add("hearth-transition");

    wardrobeCreak.pause();
    moorWind.pause();
    fireplace.pause();

    collapseSound.currentTime = 0;
    collapseSound.play();

    // Wait for the black overlay, not the start of the swirl.
    const fade = document.getElementById("portal-fade");
    const fallback = window.setTimeout(enterWithens, 4500);

    function onFade(event) {
        if (event.target === fade && event.animationName === "fadeToBlack") {
            enterWithens();
        }
    }

    function cleanupPortal() {
        window.clearTimeout(fallback);
        fade.removeEventListener("animationend", onFade);
        window.removeEventListener("pagehide", cleanupPortal);
    }

    function enterWithens() {
        cleanupPortal();
        window.location.assign("top_withens/top-withens.html");
    }

    window.addEventListener("pagehide", cleanupPortal);
    fade.addEventListener("animationend", onFade);
    wrapper.classList.add("portal-active");
}

// Back may restore the completed animation from the browser cache.
window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    const wrapper = document.querySelector(".room-wrapper");
    if (!wrapper.classList.contains("portal-active")) return;
    wrapper.classList.remove("portal-active");
    document.body.classList.remove("hearth-transition");
    collapseSound.pause();
    collapseSound.currentTime = 0;
    moorWind.play().catch(() => {});
    fireplace.play().catch(() => {});
});
