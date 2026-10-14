function switchForm(type) {
            const formFeu = document.getElementById('form-feu');
            const formRefuge = document.getElementById('form-refuge');
            const btnFeu = document.getElementById('btn-tab-feu');
            const btnRefuge = document.getElementById('btn-tab-refuge');

            if (type === 'feu') {
                formFeu.style.display = 'block';
                formRefuge.style.display = 'none';
                btnFeu.style.background = '#e63946';
                btnFeu.style.color = 'white';
                btnRefuge.style.background = '#f1f1f1';
                btnRefuge.style.color = '#333';
            } else {
                formFeu.style.display = 'none';
                formRefuge.style.display = 'block';
                btnRefuge.style.background = '#2a9d8f';
                btnRefuge.style.color = 'white';
                btnFeu.style.background = '#f1f1f1';
                btnFeu.style.color = '#333';
            }
        }