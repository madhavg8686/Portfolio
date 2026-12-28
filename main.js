// Release demo: requests travel along a junction to version 1 or version 2.
(() => {
  const $ = (id) => document.getElementById(id);
  const demo = document.querySelector(".demo");
  const svg = $("lines");
  const NS = "http://www.w3.org/2000/svg";
  const COLORS = { ink: "#14233b", v1: "#1d4fd7", v2: "#0b7a55", bad: "#c8213a" };
  const pin = "terraform apply -var release=v2 -var stable_version=1";

  // share = percent of requests sent to version 2
  const STAGES = {
    start: {
      share: 0, two: "Not released", cmd: "terraform apply -var release=v1",
      say: "Everyone is on version 1. Version 2 is ready to go.",
      actions: [["Send 10% to version 2", "canary"]],
    },
    canary: {
      share: 10, cmd: `${pin} -var canary_traffic_percentage=10`,
      say: "One request in ten now reaches version 2. If it goes wrong, few people notice.",
      actions: [["Release to everyone", "full"], ["Break version 2", "canaryBroken", "danger"]],
    },
    canaryBroken: {
      share: 10, broken: true, cmd: `${pin} -var canary_traffic_percentage=10`,
      say: "Version 2 is failing, but nine requests in ten are still fine.",
      actions: [["Roll back", "back"]],
    },
    full: {
      share: 100, cmd: "terraform apply -var release=v2",
      say: "Everyone is on version 2. Version 1 is kept, in case you need it.",
      actions: [["Break version 2", "fullBroken", "danger"], ["Start again", "start", "quiet"]],
    },
    fullBroken: {
      share: 100, broken: true, cmd: "terraform apply -var release=v2",
      say: "Version 2 is failing for everyone. This is what the 10% step is for.",
      actions: [["Roll back", "back"]],
    },
    back: {
      share: 0, two: "Kept, no traffic", cmd: pin,
      say: "Everyone is back on version 1. No code was rebuilt or uploaded.",
      actions: [["Start again", "start", "quiet"]],
    },
  };

  let stage = STAGES.start;
  let paths = {};
  let dots = [];
  let sent = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = reduced.matches;
  let visible = true;
  let frame = 0;
  let last = 0;
  let wait = 0;

  const el = (name, attrs) => {
    const node = document.createElementNS(NS, name);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    svg.append(node);
    return node;
  };

  function layout() {
    const w = svg.clientWidth;
    const h = svg.clientHeight;
    const right = w - (w < 700 ? 128 : 190);
    const fork = right * (w < 700 ? 0.3 : 0.42);
    const join = right * (w < 700 ? 0.78 : 0.68);
    const mid = h / 2;
    const bend = (y) => `M0 ${mid}H${fork}C${(fork + join) / 2} ${mid} ${(fork + join) / 2} ${y} ${join} ${y}H${right}`;
    svg.replaceChildren();
    dots = [];
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    paths.two = el("path", { d: bend(h - 58), fill: "none", "stroke-linecap": "round" });
    paths.one = el("path", { d: bend(58), fill: "none", "stroke-linecap": "round" });
    paths.in = el("path", { d: `M0 ${mid}H${fork}`, fill: "none", stroke: COLORS.ink, "stroke-width": 16, "stroke-linecap": "round" });
    paint();
  }

  // Line thickness shows the split even when nothing is moving.
  function paint() {
    const two = stage.share;
    const width = (share) => (share === 0 ? 3 : 6 + share / 10);
    paths.one.setAttribute("stroke", COLORS.v1);
    paths.one.setAttribute("stroke-width", width(100 - two));
    paths.one.setAttribute("stroke-dasharray", two === 100 ? "2 9" : "none");
    paths.two.setAttribute("stroke", stage.broken ? COLORS.bad : COLORS.v2);
    paths.two.setAttribute("stroke-width", width(two));
    paths.two.setAttribute("stroke-dasharray", two === 0 ? "2 9" : "none");
  }

  function show(name, focus) {
    stage = STAGES[name];
    sent = 0;
    demo.classList.toggle("failing", Boolean(stage.broken));
    $("say").textContent = stage.say;
    $("cmd").textContent = stage.cmd;
    $("share-1").textContent = stage.share === 100 ? "Kept, no traffic" : `${100 - stage.share}% of traffic`;
    $("share-2").textContent = stage.broken ? `Failing, ${stage.share}% of traffic` : stage.two || `${stage.share}% of traffic`;
    $("actions").replaceChildren(...stage.actions.map(([label, next, style]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      if (style) button.className = style;
      button.addEventListener("click", () => show(next, true));
      return button;
    }));
    paint();
    if (focus) $("actions").firstElementChild.focus({ preventScroll: true });
  }

  function addDot() {
    sent += 1;
    const two = stage.share === 100 || (stage.share === 10 && sent % 10 === 4);
    const path = two ? paths.two : paths.one;
    dots.push({ path, two, at: 0, length: path.getTotalLength(), node: el("circle", { r: 5, fill: "#fff", "stroke-width": 0 }) });
  }

  function tick(now) {
    const step = Math.min(now - last, 60);
    last = now;
    wait -= step;
    if (wait <= 0) {
      addDot();
      wait = 210;
    }
    dots = dots.filter((dot) => {
      dot.at += step * 0.24;
      if (dot.at >= dot.length) {
        dot.node.remove();
        return false;
      }
      const point = dot.path.getPointAtLength(dot.at);
      dot.node.setAttribute("cx", point.x);
      dot.node.setAttribute("cy", point.y);
      return true;
    });
    frame = requestAnimationFrame(tick);
  }

  function run() {
    cancelAnimationFrame(frame);
    if (paused || !visible) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function labelPause() {
    $("pause").textContent = paused ? "Play traffic" : "Pause traffic";
  }

  $("pause").addEventListener("click", () => {
    paused = !paused;
    labelPause();
    run();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  }).observe(demo);
  let seen = 0;
  new ResizeObserver(() => {
    if (svg.clientWidth !== seen) {
      seen = svg.clientWidth;
      layout();
    }
  }).observe(svg);

  layout();
  show("start");
  labelPause();
  run();
})();
