const icon = (name, style = 'outline') => fetch(`https://cdn.jsdelivr.net/npm/@tabler/icons@latest/icons/${style}/${name}.svg`).then(r => { if (!r.ok) throw new Error(`Unknown icon: ${style}/${name}`); return r.text(); });

const SIDE_TOGGLE_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0080ff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="icon icon-tabler icons-tabler-outline icon-tabler-device-ipad-horizontal"><path stroke="none" d="M0 0h24v24H0z" fill="none" /><path d="M3 6a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-12" /><path d="M9 17h6" /></svg>';
// const LAYOUT_NAVBAR_SVG = await icon('layout-navbar');
// const LAYOUT_SIDEBAR_SVG = await icon('layout-sidebar');
const LAYOUT_NAVBAR_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="icon icon-tabler icons-tabler-outline icon-tabler-layout-navbar"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12" /><path d="M4 9l16 0" /></svg>';
const LAYOUT_SIDEBAR_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="icon icon-tabler icons-tabler-outline icon-tabler-layout-sidebar"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12" /><path d="M9 4l0 16" /></svg>';

// const NAV_STYLE_ID = 'mnmlui-nav-dynamic-style';
// if (typeof document !== 'undefined' && !document.getElementById(NAV_STYLE_ID)) {
//     const style = document.createElement('style');
//     style.id = NAV_STYLE_ID;
//     document.head.append(style);
// }

function cleanSVG(svg) {
    if (!svg) return null;

    const element = typeof svg === 'string'
        ? new DOMParser().parseFromString(svg.trim(), 'image/svg+xml').documentElement
        : svg;

    if (!element || element.tagName.toLowerCase() !== 'svg') return null;

    element.querySelectorAll('style').forEach((style) => style.remove());

    [element, ...element.querySelectorAll('*')].forEach((node) => {
        node.removeAttribute('xmlns');
        node.removeAttribute('width');
        node.removeAttribute('height');
        node.removeAttribute('class');
        node.removeAttribute('id');
        node.removeAttribute('style');
        node.removeAttribute('stroke-width');

        const fill = node.getAttribute('fill');
        if (fill && fill.toLowerCase() !== 'none' && !fill.startsWith('url(')) {
            node.setAttribute('fill', 'currentColor');
        }

        const stroke = node.getAttribute('stroke');
        if (stroke && stroke.toLowerCase() !== 'none' && !stroke.startsWith('url(')) {
            node.setAttribute('stroke', 'currentColor');
        }
    });

    return element;
}

class NavSeparation { }

class NavButton {
    constructor(svg, label = '', onClick = null) {
        this.svg = svg;
        this.label = label;
        this.onClick = onClick;
    }

    createElement({
        includeIcon = true,
        includeLabel = false,
        rawIcon = false,
        className = 'tabItem'
    } = {}) {
        const icon = includeIcon ? cleanSVG(this.svg) : null;

        if (rawIcon && !includeLabel) {
            if (!icon) return null;
            if (typeof this.onClick === 'function') {
                icon.addEventListener('click', (e) => this.onClick(e, this));
            }
            return icon;
        }

        const el = document.createElement('div');
        el.className = className;
        if (icon) el.append(icon);

        if (includeLabel && this.label) {
            const text = document.createElement('p');
            text.textContent = this.label;
            el.append(text);
        }

        if (typeof this.onClick === 'function') {
            el.addEventListener('click', (e) => this.onClick(e, this));
        }

        return el;
    }
}

class ButtonSlot {
    constructor(className, onChange = null) {
        this.className = className;
        this.entries = []; // NavButton | NavSeparation
        this.onChange = onChange;
    }

    addButton(svg, label = '', onClick = null) {
        const btn = new NavButton(svg, label, onClick);
        this.entries.push(btn);
        this.onChange?.();
        return btn;
    }

    addGap() {
        const sep = new NavSeparation();
        this.entries.push(sep);
        this.onChange?.();
        return sep;
    }

    addSeparation() {
        return this.addGap();
    }

    clear() {
        this.entries = [];
        this.onChange?.();
    }

    get isEmpty() {
        return this.entries.length === 0;
    }

    createElement({ includeLabels = false } = {}) {
        const slot = document.createElement('div');
        slot.className = this.className;

        let currentGroup = [];
        const flushGroup = () => {
            if (currentGroup.length === 0) return;

            const groupEl = document.createElement('div');
            groupEl.className = 'glassy button';

            currentGroup.forEach((btn) => {
                const el = btn.createElement({
                    includeLabel: includeLabels,
                    rawIcon: !includeLabels
                });
                if (el) groupEl.append(el);
            });

            slot.append(groupEl);
            currentGroup = [];
        };

        for (const entry of this.entries) {
            if (entry instanceof NavSeparation) {
                flushGroup();
            } else {
                currentGroup.push(entry);
            }
        }

        flushGroup();
        return slot;
    }
}

class LeadingButtons extends ButtonSlot {
    constructor(onChange = null) {
        super('leading', onChange);
    }
}

class TrailingButtons extends ButtonSlot {
    constructor(onChange = null) {
        super('trailing', onChange);
    }
}

class NavBarSection {
    constructor(id, onChange = null) {
        this.id = id;
        this.onChange = onChange;
        this.leading = new LeadingButtons(onChange);
        this.trailing = new TrailingButtons(onChange);
    }

    get isEmpty() {
        return this.leading.isEmpty && this.trailing.isEmpty;
    }

    createElement({ includeLabels = false } = {}) {
        if (this.isEmpty) return null;

        const row = document.createElement('div');
        row.id = this.id;

        if (!this.leading.isEmpty) row.append(this.leading.createElement({ includeLabels }));
        if (!this.trailing.isEmpty) row.append(this.trailing.createElement({ includeLabels }));

        return row;
    }
}

class TopNavSection extends NavBarSection {
    constructor(onChange = null) {
        super('topBtns', onChange);
    }
}

class BottomNavSection extends NavBarSection {
    constructor(onChange = null) {
        super('bottomBtns', onChange);
    }
}

class ActionButton extends NavButton {
    createElement(type) {
        const icon = cleanSVG(this.svg);
        if (!icon) return null;

        const onTrigger = (e) => {
            if (typeof this.onClick === 'function') this.onClick(e, this);
        };

        if (type === 'Large') {
            icon.id = 'actionBtn';
            icon.addEventListener('click', onTrigger);
            return icon;
        }

        const btn = document.createElement('div');
        btn.id = 'actionBtn';
        btn.className = 'glassy';
        btn.append(icon);

        btn.addEventListener('click', onTrigger);
        return btn;
    }
}

class AccessoryBar {
    constructor({ artwork = '', title = '', subtitle = '', controls = [], content = null } = {}) {
        this.artwork = artwork;
        this.title = title;
        this.subtitle = subtitle;
        this.controls = Array.isArray(controls) ? controls : [];
        this.content = content;
    }

    createElement() {
        const bar = document.createElement('div');
        bar.id = 'accessoryBar';
        bar.className = 'glassy';

        if (typeof this.content === 'function') {
            const custom = this.content(bar, this);
            if (custom instanceof Element) bar.append(custom);
            return bar;
        }

        if (this.content instanceof Element) {
            bar.append(this.content);
            return bar;
        }

        if (this.artwork) {
            const img = document.createElement('img');
            img.src = this.artwork;
            img.alt = this.title || 'Accessory artwork';
            bar.append(img);
        }

        if (this.title || this.subtitle) {
            const details = document.createElement('div');
            details.className = 'details';

            if (this.title) {
                const titleEl = document.createElement('p');
                titleEl.className = 'title';
                titleEl.textContent = this.title;
                details.append(titleEl);
            }

            if (this.subtitle) {
                const subtitleEl = document.createElement('p');
                subtitleEl.className = 'subtitle';
                subtitleEl.textContent = this.subtitle;
                details.append(subtitleEl);
            }

            bar.append(details);
        }

        this.controls.forEach((ctrl) => {
            const icon = cleanSVG(ctrl.svg);
            if (!icon) return;
            if (typeof ctrl.onClick === 'function') {
                icon.addEventListener('click', (e) => ctrl.onClick(e, this));
            }
            bar.append(icon);
        });

        return bar;
    }
}

class Navbar {
    static BREAKPOINTS = {
        smallMax: 450,
        mediumMax: 700
    };

    #onResize = () => {
        this.#handleResize();
    };

    constructor({ defaultDesktopType = 'Large' } = {}) {
        this.tabs = [];
        const onSectionChange = () => this.render();
        this.top = new TopNavSection(onSectionChange);
        this.bottom = new BottomNavSection(onSectionChange);
        this.actionBtn = null;
        this.accessoryBar = null;
        this.sideToggleVisible = true;
        this.desktopType = defaultDesktopType === 'Ultra' ? 'Ultra' : 'Large';
        this.selectedIndex = 0;

        this.element = document.createElement('nav');
        this.element.setAttribute('type', this.getActiveType());

        window.addEventListener('resize', this.#onResize, { passive: true });
    }

    showSideToggleIcon(visible = true) {
        this.sideToggleVisible = Boolean(visible);
        this.render();
        return this;
    }

    addTab(svg, label, onClick = null) {
        if (!svg || !label) {
            throw new Error('Navbar.addTab requires both an svg and a name/label.');
        }

        const tab = new NavButton(svg, label, (e, item) => {
            const idx = this.tabs.indexOf(item);
            if (idx !== -1) this.selectTab(idx);
            if (typeof onClick === 'function') onClick(e, item);
        });

        this.tabs.push(tab);
        this.render();
        return tab;
    }

    selectTab(index) {
        if (index < 0 || index >= this.tabs.length) return;
        this.selectedIndex = index;

        const tabBar = this.element.querySelector('#tabBar');
        if (!tabBar) {
            this.render();
            return;
        }

        const items = [...tabBar.querySelectorAll(':scope > .tabItem')];
        items.forEach((el, idx) => {
            if (idx === this.selectedIndex) {
                el.id = 'selected';
            } else if (el.id === 'selected') {
                el.removeAttribute('id');
            }
        });
    }

    addActionButton(svg, label = '', onClick = null) {
        if (!svg) {
            this.removeActionButton();
            return null;
        }
        this.actionBtn = new ActionButton(svg, label, onClick);
        this.render();
        return this.actionBtn;
    }

    removeActionButton() {
        this.actionBtn = null;
        this.render();
    }

    addAccessoryBar(configOrBar = null) {
        if (!configOrBar) {
            this.removeAccessoryBar();
            return null;
        }
        this.accessoryBar = configOrBar instanceof AccessoryBar
            ? configOrBar
            : new AccessoryBar(configOrBar);
        this.render();
        return this.accessoryBar;
    }

    removeAccessoryBar() {
        this.accessoryBar = null;
        this.render();
    }

    toggleDesktopLayout() {
        this.desktopType = this.desktopType === 'Large' ? 'Ultra' : 'Large';
        this.render();
        return this.desktopType;
    }

    getActiveType(width = window.innerWidth) {
        if (width <= Navbar.BREAKPOINTS.smallMax) return 'Small';
        if (width <= Navbar.BREAKPOINTS.mediumMax) return 'Medium';
        return this.desktopType;
    }

    #handleResize() {
        const currentType = this.element.getAttribute('type');
        const nextType = this.getActiveType();

        if (window.innerWidth <= Navbar.BREAKPOINTS.mediumMax) {
            this.desktopType = 'Large';
        }

        if (nextType !== currentType) {
            this.render();
        }
    }

    #buildNavToggle(type) {
        const svg = type === 'Ultra' ? LAYOUT_SIDEBAR_SVG : LAYOUT_NAVBAR_SVG;
        const toggle = cleanSVG(svg);
        if (!toggle) return null;
        toggle.id = 'nav-toggle';
        toggle.addEventListener('click', () => this.toggleDesktopLayout());
        return toggle;
    }

    render() {
        const hasContent =
            this.tabs.length > 0 ||
            !this.top.isEmpty ||
            !this.bottom.isEmpty;

        if (!hasContent) {
            this.element.replaceChildren();
            return;
        }

        const type = this.getActiveType();
        this.element.setAttribute('type', type);

        const includeTabLabels = type === 'Small' || type === 'Large' || type === 'Ultra';
        const includeTabIcons = type !== 'Large';
        const topEl = this.top.createElement({ includeLabels: false });
        const bottomEl = this.bottom.createElement({ includeLabels: false });
        const accessoryEl = this.accessoryBar ? this.accessoryBar.createElement() : null;
        const actionEl = this.actionBtn ? this.actionBtn.createElement(type) : null;

        const children = [];
        if (topEl) children.push(topEl);
        if (bottomEl) children.push(bottomEl);

        if (this.tabs.length > 0) {
            const maxVisibleTabs = this.actionBtn ? 4 : 5;
            const visibleTabs =
                type === 'Small' || type === 'Medium'
                    ? this.tabs.slice(0, maxVisibleTabs)
                    : this.tabs;

            const tabBar = document.createElement('div');
            tabBar.id = 'tabBar';
            tabBar.className = 'glassy';

            if ((type === 'Large' || type === 'Ultra') && this.sideToggleVisible) {
                const toggle = this.#buildNavToggle(type);
                if (toggle) tabBar.append(toggle);
            }

            visibleTabs.forEach((tab, idx) => {
                const tabEl = tab.createElement({
                    includeIcon: includeTabIcons,
                    includeLabel: includeTabLabels,
                    className: 'tabItem'
                });
                if (idx === this.selectedIndex) {
                    tabEl.id = 'selected';
                }
                tabBar.append(tabEl);
            });

            if (type === 'Small') {
                if (accessoryEl) children.push(accessoryEl);
                children.push(tabBar);
                if (actionEl) children.push(actionEl);
            } else if (type === 'Medium') {
                children.push(tabBar);
                if (actionEl) children.push(actionEl);
                if (accessoryEl) children.push(accessoryEl);
            } else {
                if (actionEl) tabBar.append(actionEl);
                children.push(tabBar);
                if (accessoryEl) children.push(accessoryEl);
            }
        } else {
            if (accessoryEl) children.push(accessoryEl);
            if (actionEl) children.push(actionEl);
        }

        this.element.replaceChildren(...children);
    }

    present(target = document.body) {
        this.render();
        this.element.classList.remove('removed');
        if (!this.element.isConnected) {
            target.append(this.element);
        }
        return this;
    }

    remove() {
        this.element.classList.add('removed');
        return this;
    }

    destroy() {
        window.removeEventListener('resize', this.#onResize);
        this.element.remove();
        return this;
    }
}

// https://tabler.io/icons

const homeSVG = await icon("home", "filled");
const newSVG = await icon('layout-grid', "filled");
const radioSVG = await icon("radio");
const librarySVG = await icon("books");
const profileSVG = await icon("user");
const searchSVG = await icon('search');

const backSVG = await icon('chevron-left');
const filterSVG = await icon('adjustments-horizontal');
const pinSVG = await icon('pin');
const shareSVG = await icon('share');
const settingsSVG = await icon('settings');
const maximizeSVG = await icon('maximize');
const minimizeSVG = await icon('minimize');

const toggleFullscreen = async () => {
    try {
        if (!document.fullscreenElement) {
            await document.documentElement.requestFullscreen();
        } else {
            await document.exitFullscreen();
        }
    } catch (err) {
        console.error('Fullscreen toggle failed:', err);
    }
};


const nav = new Navbar();

nav.addTab(homeSVG, 'Home');
nav.addTab(newSVG, 'New');
nav.addTab(radioSVG, 'Radio');
nav.addTab(librarySVG, 'Library');
nav.addTab(profileSVG, 'Profile');
nav.addActionButton(searchSVG, 'Search', () => console.log('Search'));


nav.top.trailing.addButton(shareSVG, 'Share');

nav.top.leading.addButton(backSVG, 'Back');
// nav.top.leading.addGap();
nav.top.leading.addButton(filterSVG, 'Filter');


nav.bottom.leading.addButton(pinSVG, 'Pin');

nav.bottom.trailing.addButton(settingsSVG, 'Settings');
// nav.bottom.trailing.addGap();
const fullscreenBtn = nav.bottom.trailing.addButton(maximizeSVG, 'Fullscreen', toggleFullscreen);
document.addEventListener('fullscreenchange', () => {
    fullscreenBtn.svg = document.fullscreenElement ? minimizeSVG : maximizeSVG;
    nav.render();
});


nav.present();