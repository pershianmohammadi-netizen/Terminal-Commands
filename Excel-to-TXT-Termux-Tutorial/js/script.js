/* =========================
   SWITCH VIEWS
========================= */

function switchView(id, button) {

    document.querySelectorAll('.view-page')
        .forEach(page => {
            page.classList.remove('active');
        });

    document.querySelectorAll('.view-tab')
        .forEach(tab => {
            tab.classList.remove('active');
        });

    document.getElementById(id).classList.add('active');

    button.classList.add('active');

    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });

}


/* =========================
   THEME
========================= */

function toggleTheme() {

    const html = document.documentElement;

    const current = html.dataset.theme;

    const next = current === 'dark'
        ? 'light'
        : 'dark';

    html.dataset.theme = next;

    localStorage.setItem('theme', next);

}

const savedTheme = localStorage.getItem('theme');

if (savedTheme) {
    document.documentElement.dataset.theme = savedTheme;
}


/* =========================
   COPY CODE
========================= */

document.querySelectorAll('.copy-btn').forEach(button => {

    button.addEventListener('click', async () => {

        const code = button
            .closest('.code-box')
            .querySelector('code')
            .innerText;

        try {

            await navigator.clipboard.writeText(code);

            button.innerText = '✓ کپی شد';

            setTimeout(() => {
                button.innerText = 'کپی کد';
            }, 1800);

        } catch (error) {

            button.innerText = 'کپی ناموفق';

        }

    });

});
