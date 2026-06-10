const toggle = document.querySelector('.menu-toggle');
const navRight = document.querySelector('.nav-links.right');

if (toggle && navRight) {
    toggle.addEventListener('click', () => {
        navRight.classList.toggle('open');
    });
}
