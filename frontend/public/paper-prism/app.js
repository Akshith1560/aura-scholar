"use strict";
(function () {
    const cards = [
        [
            "Why does FSRS track stability separately from difficulty?",
            "Stability measures memory decay interval; difficulty adjusts how fast stability grows after recall.",
        ],
        ["What is the derivative of ln(x)?", "1 / x for x > 0."],
        [
            "What invariant guarantees O(log n) lookup in a balanced BST?",
            "Subtree heights differ by at most 1 (or bounded black-height in RB trees).",
        ],
    ];
    let idx = 0;
    const fc = document.getElementById("fc");
    const paint = () => {
        document.getElementById("q-text").textContent = cards[idx][0];
        document.getElementById("a-text").textContent = cards[idx][1];
        document.getElementById("card-count").textContent =
            `${idx + 1} / ${cards.length}`;
        fc.classList.remove("flipped");
    };
    fc.onclick = () => fc.classList.toggle("flipped");
    fc.onkeydown = (e) => {
        if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            fc.classList.toggle("flipped");
        }
    };
    document.querySelectorAll(".fsrs button").forEach((b) => (b.onclick = () => {
        const lbl = b.textContent;
        idx = (idx + 1) % cards.length;
        paint();
        document.getElementById("fsrs-out").textContent =
            `Recorded "${lbl}" · Next interval scheduled.`;
    }));
    document.getElementById("theme-btn").onclick = (e) => {
        const dk = document.body.classList.toggle("dark");
        e.currentTarget.textContent = dk
            ? "Paper Mode"
            : "Espresso Mode";
    };
    const arc = document.getElementById("p-arc"), tl = document.getElementById("t-label"), tb = document.getElementById("timer-btn");
    const duration = 25 * 60 * 1000;
    let remaining = duration, end = 0, interval = null;
    function renderTime() {
        const seconds = Math.ceil(remaining / 1000);
        tl.textContent =
            String(Math.floor(seconds / 60)).padStart(2, "0") +
                ":" +
                String(seconds % 60).padStart(2, "0");
        arc.setAttribute("stroke-dashoffset", String(314.16 * (1 - remaining / duration)));
    }
    function stopTimer() {
        if (interval !== null)
            clearInterval(interval);
        interval = null;
        tb.textContent = remaining ? "Resume" : "Reset";
    }
    function refreshTime() {
        if (interval === null)
            return;
        // Background tabs can skip many callbacks. Measure elapsed time directly.
        remaining = Math.max(0, Math.min(remaining, end - Date.now()));
        renderTime();
        if (!remaining)
            stopTimer();
    }
    document.addEventListener("visibilitychange", refreshTime);
    tb.onclick = () => {
        if (interval !== null) {
            refreshTime();
            if (remaining)
                stopTimer();
        }
        else if (!remaining) {
            remaining = duration;
            renderTime();
            tb.textContent = "Start 25:00";
        }
        else {
            end = Date.now() + remaining;
            tb.textContent = "Pause";
            interval = window.setInterval(refreshTime, 1000);
        }
    };
    const h = document.getElementById("heat");
    [
        1, 2, 3, 2, 3, 3, 1, 0, 2, 3, 3, 2, 3, 1, 2, 3, 2, 3, 3, 3, 0, 2, 3, 2, 3,
        3, 2, 3,
    ].forEach((lvl) => {
        const i = document.createElement("i");
        if (lvl)
            i.className = "l" + lvl;
        h.appendChild(i);
    });
    paint();
})();
