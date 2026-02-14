const status = (msg) => document.getElementById('uploadStatus').innerText = msg;

// --- CREATE LESSON ---
async function createLesson() {
    const fileInput = document.getElementById('lessonFile');
    if (fileInput.files.length === 0) return alert("Please select a .txt file");

    const formData = new FormData();
    formData.append("file", fileInput.files[0]);

    status("Uploading...");
    try {
        const response = await fetch('/lessons', { method: 'POST', body: formData });
        if (response.ok) {
            const lesson = await response.json();
            status(`Success! ID: ${lesson.id}`);
            loadLessons();
        } else {
            status(`Error ${response.status}: Failed to create.`);
        }
    } catch (err) {
        status("Network error: " + err.message);
    }
}

// --- LOAD LESSONS (List Pagination) ---
let currentLessonListPage = 0;

async function loadLessons(page = 0) {
    currentLessonListPage = page;
    const listDiv = document.getElementById('lessonList');
    listDiv.innerHTML = "<p class='status-text'>Loading lessons...</p>";

    try {
        const response = await fetch(`/lessons?pageNo=${page}&pageSize=10`);
        if (response.ok) {
            const data = await response.json();
            const lessons = data.content || [];

            if (lessons.length === 0) {
                listDiv.innerHTML = "<p class='status-text'>No lessons found.</p>";
                return;
            }

            let html = lessons.map(l => `
                <div class="lesson-item">
                    <span><strong>${l.title || 'Lesson'}</strong></span>
                    <div class="button-group">
                        <button class="btn btn-primary" onclick="viewContent('${l.id}')">View</button>
                        <button class="btn btn-danger" onclick="deleteLesson('${l.id}')">Delete</button>
                    </div>
                </div>
            `).join('');

            html += `
                <div class="pagination-controls" style="margin-top: 15px; display: flex; gap: 10px;">
                    <button class="btn" ${data.pageNo === 0 ? 'disabled' : ''} onclick="loadLessons(${data.pageNo - 1})">Previous</button>
                    <span>Page ${data.pageNo + 1}</span>
                    <button class="btn" ${data.last ? 'disabled' : ''} onclick="loadLessons(${data.pageNo + 1})">Next</button>
                </div>
            `;
            listDiv.innerHTML = html;
        }
    } catch (err) {
        listDiv.innerHTML = `<p class='status-text'>Error: ${err.message}</p>`;
    }
}

// --- VIEW LESSON CONTENT (Text Pagination) ---
async function viewContent(id, page = 0) {
    document.getElementById('currentLessonId').innerText = id;
    const display = document.getElementById('contentDisplay');
    const translationBox = document.getElementById('translationBox');
    const wordCountDisplay = document.getElementById('wordCount');

    translationBox.classList.remove('show');
    display.innerText = "Loading content...";

    try {
        // Updated to use pageSize 500 and the specific page number
        const response = await fetch(`/lessons/${id}/content?pageNo=${page}&pageSize=500`);
        if (response.ok) {
            const data = await response.json();

            // Reusing your PagedResponse structure
            const paged = data.pagedResponse;
            const textForThisPage = paged.content[0] || "";

            const tokens = textForThisPage.split(/(\s+)/);
            display.innerHTML = '';

            tokens.forEach((token, index) => {
                if (token.trim().length > 0) {
                    const span = document.createElement('span');
                    span.className = 'word';
                    span.innerText = token;
                    span.dataset.index = index;
                    display.appendChild(span);
                } else {
                    display.appendChild(document.createTextNode(token));
                }
            });

            wordCountDisplay.innerText = `Total Words: ${data.totalWords} | Page ${paged.pageNo + 1} of ${paged.totalPages}`;

            // Call helper to render Prev/Next buttons for the text
            renderContentPagination(id, paged);
        }
    } catch (err) {
        display.innerText = "Error: " + err.message;
    }
}

// Helper to render pagination specifically for the long text reading area
function renderContentPagination(id, paged) {
    let controls = document.getElementById('contentPagination');

    // Create controls if they don't exist, otherwise update them
    if (!controls) {
        controls = document.createElement('div');
        controls.id = 'contentPagination';
        controls.className = 'button-group';
        controls.style.marginTop = '15px';
        document.getElementById('contentDisplay').after(controls);
    }

    controls.innerHTML = `
        <button class="btn btn-secondary" ${paged.pageNo === 0 ? 'disabled' : ''}
            onclick="viewContent('${id}', ${paged.pageNo - 1})">Previous Page</button>
        <button class="btn btn-secondary" ${paged.last ? 'disabled' : ''}
            onclick="viewContent('${id}', ${paged.pageNo + 1})">Next Page</button>
    `;
}

// --- MULTI-WORD SELECTION LOGIC ---
function clearSelection() {
    document.querySelectorAll('.word.selected').forEach(el => el.classList.remove('selected'));
    document.getElementById('translationBox').classList.remove('show');
}

document.addEventListener('click', function(e) {
    const isWord = e.target.classList.contains('word');
    const translationBox = document.getElementById('translationBox');

    if (isWord) {
        e.target.classList.toggle('selected');
        const selectedElements = Array.from(document.querySelectorAll('.word.selected'));

        if (selectedElements.length > 0) {
            selectedElements.sort((a, b) => parseInt(a.dataset.index) - parseInt(b.dataset.index));
            const phrase = selectedElements.map(el => el.innerText).join(' ');
            requestTranslation(phrase);
        } else {
            translationBox.classList.remove('show');
        }
    } else if (!translationBox.contains(e.target)) {
        clearSelection();
    }
});

async function requestTranslation(text) {
    const box = document.getElementById('translationBox');
    const result = document.getElementById('translatedText');

    box.classList.add('show');
    result.innerText = "Translating phrase...";

    try {
        const response = await fetch('/translations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                text: text,
                sourceLang: 'en',
                targetLang: 'pl'
            })
        });

        if (response.ok) {
            const data = await response.json();
            result.innerText = data.translatedText;
        } else {
            result.innerText = "Translation error (Status: " + response.status + ")";
        }
    } catch (err) {
        result.innerText = "Error: " + err.message;
    }
}

// --- DELETE LESSON ---
async function deleteLesson(id) {
    if (!confirm("Are you sure you want to delete this lesson?")) return;

    try {
        const response = await fetch(`/lessons/${id}`, { method: 'DELETE' });
        if (response.ok) {
            if (document.getElementById('currentLessonId').innerText === id) {
                document.getElementById('currentLessonId').innerText = "None";
                document.getElementById('contentDisplay').innerText = "Select a lesson to view its text content...";
                document.getElementById('translationBox').classList.remove('show');
                document.getElementById('wordCount').innerText = "";
                const pag = document.getElementById('contentPagination');
                if(pag) pag.remove();
            }
            loadLessons();
        } else {
            alert("Failed to delete lesson.");
        }
    } catch (err) {
        console.error("Delete error:", err);
    }
}