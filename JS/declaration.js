
        function switchForm(type) {
            const formFeu = document.getElementById('form-feu');
            const formRefuge = document.getElementById('form-refuge');
            const btnFeu = document.getElementById('btn-tab-feu');
            const btnRefuge = document.getElementById('btn-tab-refuge');

            if (type === 'feu') {
                formFeu.style.display = 'block';
                formRefuge.style.display = 'none';
                btnFeu.className = 'tab-btn active-feu';
                btnRefuge.className = 'tab-btn';
            } else {
                formFeu.style.display = 'none';
                formRefuge.style.display = 'block';
                btnRefuge.className = 'tab-btn active-refuge';
                btnFeu.className = 'tab-btn';
            }
        }