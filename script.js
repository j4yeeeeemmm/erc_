/**
 * ===========================================================================
 * ERC Document Management System - Simplified JavaScript
 * ===========================================================================
 */

// =============================================================================
// Data Storage
// =============================================================================
let documents = {
    resolutions: [],
    orders: [],
    decisions: []
};

let currentFilter = 'all';
let currentYearFilter = '';
let currentSearchFilter = '';

const ITEMS_PER_PAGE = 20;
const MANAGE_ITEMS_PER_PAGE = 20;
const MAX_VISIBLE_PAGES = 20;
let currentPage = 1;
let currentManagePage = 1;

let manageFilters = {
    search: '',
    type: '',
    year: ''
};

// =============================================================================
// FIXED: Add missing toggleIssuanceDropdown function
// =============================================================================
function toggleIssuanceDropdown() {
    const dropdown = document.getElementById('issuanceDropdown');
    dropdown.classList.toggle('show');
}

function filterIssuance(type) {
    currentFilter = type;
    currentPage = 1;
    
    const labels = {
        'all': 'All Issuances',
        'resolutions': 'Resolutions',
        'orders': 'Orders',
        'decisions': 'Decisions'
    };
    document.getElementById('currentIssuanceLabel').textContent = labels[type];
    
    const filterLabels = {
        'all': 'ALL ISSUANCES:',
        'resolutions': 'RESOLUTIONS & RULES:',
        'orders': 'ORDERS:',
        'decisions': 'DECISIONS:'
    };
    document.getElementById('filterLabel').textContent = filterLabels[type];
    
    document.querySelectorAll('.dropdown-item').forEach(item => {
        item.classList.remove('active');
    });
    event.target.classList.add('active');
    
    document.getElementById('issuanceDropdown').classList.remove('show');
    
    updatePublicView();
    
    const mainContent = document.querySelector('.main-content');
    if (mainContent) {
        mainContent.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

document.addEventListener('click', (event) => {
    const dropdown = document.getElementById('issuanceDropdown');
    const issuanceBtn = document.querySelector('.issuance-btn');
    
    if (dropdown && !dropdown.contains(event.target) && !issuanceBtn.contains(event.target)) {
        dropdown.classList.remove('show');
    }
});

// =============================================================================
// Hover Effects (JS-based for dynamic content)
// =============================================================================
function applyHoverEffects() {
    const cards = document.querySelectorAll('.document-card');

    cards.forEach(card => {
        const title = card.querySelector('.document-title');
        const downloadBtn = card.querySelector('.download-btn');

        // -----------------------------
        // Card hover
        // -----------------------------
        card.addEventListener('mouseenter', () => {
            card.style.transform = 'translateY(-6px)';
            card.style.boxShadow = '0 12px 30px rgba(0,0,0,0.12)';
        });

        card.addEventListener('mouseleave', () => {
            card.style.transform = 'translateY(0)';
            card.style.boxShadow = 'none';
        });

        // -----------------------------
        // Title hover
        // -----------------------------
        if (title) {
            title.addEventListener('mouseenter', () => {
                title.style.color = 'var(--primary-blue)';
                title.style.textDecoration = 'underline';
            });

            title.addEventListener('mouseleave', () => {
                title.style.color = '';
                title.style.textDecoration = 'none';
            });
        }

        // -----------------------------
        // Download button hover
        // -----------------------------
        if (downloadBtn) {
            downloadBtn.addEventListener('mouseenter', () => {
                downloadBtn.style.transform = 'scale(1.05)';
                downloadBtn.style.backgroundColor = 'rgba(74, 95, 157, 0.1)';
            });

            downloadBtn.addEventListener('mouseleave', () => {
                downloadBtn.style.transform = 'scale(1)';
                downloadBtn.style.backgroundColor = '';
            });
        }
    });
}


// =============================================================================
// JSON File Functions
// =============================================================================
async function loadDocuments() {
    try {
        const response = await fetch('api/load.php');
        if (!response.ok) throw new Error('Load failed');

        documents = await response.json();

        populateYearSelect();
        updatePublicView();
        updateStatistics();
        updateManageDocuments();

    } catch (error) {
        console.error(error);
        openErrorModal('Failed to Load Data', 'Unable to load documents from the server. Please try again later.');
    }
}

async function saveDocuments() {
    try {
        const response = await fetch('api/save.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(documents)
        });

        const result = await response.json();
        if (!result.success) throw new Error('Save failed');

    } catch (error) {
        console.error(error);
        openErrorModal('Failed to Save Data', 'Unable to save documents to the server. Please try again.');
    }
}

// =============================================================================
// Year Select Population
// =============================================================================
function populateYearSelect() {
    const allYears = new Set();

    ['resolutions', 'orders', 'decisions'].forEach(type => {
        documents[type].forEach(doc => {
            if (doc.year) {
                allYears.add(doc.year);
            }
        });
    });

    const sortedYears = Array.from(allYears).sort((a, b) => b - a);

    const select = document.getElementById('yearFilter');
    if (select) {
        const currentValue = select.value;
        select.innerHTML = '<option value="">-- Select Year --</option>';

        sortedYears.forEach(year => {
            const option = document.createElement('option');
            option.value = year;
            option.textContent = year;
            select.appendChild(option);
        });
        
        if (currentValue && sortedYears.includes(currentValue)) {
            select.value = currentValue;
        }
    }
}

function getYearFromDate(dateString) {
    const date = new Date(dateString);
    return date.getFullYear().toString();
}

// =============================================================================
// Manage Documents Functions
// =============================================================================
function populateManageYearFilter() {
    const allYears = new Set();
    
    ['resolutions', 'orders', 'decisions'].forEach(type => {
        documents[type].forEach(doc => {
            if (doc.year) {
                allYears.add(doc.year);
            }
        });
    });
    
    const sortedYears = Array.from(allYears).sort((a, b) => b - a);
    const select = document.getElementById('manageYearFilter');
    
    if (select) {
        const currentValue = select.value;
        select.innerHTML = '<option value="">All Years</option>';
        
        sortedYears.forEach(year => {
            const option = document.createElement('option');
            option.value = year;
            option.textContent = year;
            select.appendChild(option);
        });
        
        if (currentValue && sortedYears.includes(currentValue)) {
            select.value = currentValue;
        }
    }
}

function searchManageDocuments() {
    manageFilters.search = document.getElementById('manageSearchInput').value.toLowerCase();
    currentManagePage = 1;
    updateManageDocuments();
}

function filterManageDocuments() {
    manageFilters.type = document.getElementById('manageTypeFilter').value;
    manageFilters.year = document.getElementById('manageYearFilter').value;
    currentManagePage = 1;
    updateManageDocuments();
}

function getFilteredManageDocuments() {
    let allDocs = [
        ...documents.resolutions.map(d => ({...d, type: 'resolutions', typeName: 'Resolution'})),
        ...documents.orders.map(d => ({...d, type: 'orders', typeName: 'Order'})),
        ...documents.decisions.map(d => ({...d, type: 'decisions', typeName: 'Decision'}))
    ];
    
    if (manageFilters.type) {
        allDocs = allDocs.filter(doc => doc.type === manageFilters.type);
    }
    
    if (manageFilters.year) {
        allDocs = allDocs.filter(doc => doc.year === manageFilters.year);
    }
    
    if (manageFilters.search) {
        allDocs = allDocs.filter(doc => 
            doc.title.toLowerCase().includes(manageFilters.search)
        );
    }
    
    return allDocs.sort((a, b) => new Date(b.datePublished) - new Date(a.datePublished));
}

function changeManagePage(page) {
    const filteredDocs = getFilteredManageDocuments();
    const totalPages = Math.ceil(filteredDocs.length / MANAGE_ITEMS_PER_PAGE);
    
    if (typeof page === 'number') {
        currentManagePage = Math.max(1, Math.min(page, totalPages));
    }
    
    updateManageDocuments();
    
    const container = document.querySelector('.documents-table-container');
    if (container) {
        container.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

function renderManagePagination(totalItems) {
    const totalPages = Math.ceil(totalItems / MANAGE_ITEMS_PER_PAGE);
    const paginationContainer = document.getElementById('pagination-manage');
    const paginationInfo = document.getElementById('pagination-info-manage');
    const paginationPages = document.getElementById('pagination-pages-manage');

    if (totalItems === 0) {
        paginationContainer.style.display = 'none';
        return;
    }

    paginationContainer.style.display = 'flex';

    const start = (currentManagePage - 1) * MANAGE_ITEMS_PER_PAGE + 1;
    const end = Math.min(currentManagePage * MANAGE_ITEMS_PER_PAGE, totalItems);
    paginationInfo.textContent = `Showing ${start}-${end} of ${totalItems} documents`;

    let pagesHTML = '';
    
    pagesHTML += `<button class="pagination-btn ${currentManagePage === 1 ? 'active' : ''}" onclick="changeManagePage(1)" ${currentManagePage === 1 ? 'disabled' : ''}>First</button>`;
    
    let startPage = Math.max(1, currentManagePage - Math.floor(MAX_VISIBLE_PAGES / 2));
    let endPage = Math.min(totalPages, startPage + MAX_VISIBLE_PAGES - 1);
    
    if (endPage - startPage < MAX_VISIBLE_PAGES - 1) {
        startPage = Math.max(1, endPage - MAX_VISIBLE_PAGES + 1);
    }
    
    if (startPage > 1) {
        pagesHTML += '<span class="pagination-ellipsis">...</span>';
    }
    
    for (let i = startPage; i <= endPage; i++) {
        pagesHTML += `<button class="pagination-btn ${currentManagePage === i ? 'active' : ''}" onclick="changeManagePage(${i})">${i}</button>`;
    }
    
    if (endPage < totalPages) {
        pagesHTML += '<span class="pagination-ellipsis">...</span>';
    }
    
    pagesHTML += `<button class="pagination-btn ${currentManagePage === totalPages ? 'active' : ''}" onclick="changeManagePage(${totalPages})" ${currentManagePage === totalPages ? 'disabled' : ''}>Last</button>`;

    paginationPages.innerHTML = pagesHTML;
}

// =============================================================================
// Filter Functions
// =============================================================================
function filterByYear(year) {
    currentYearFilter = year;
    currentPage = 1;
    updatePublicView();
}

function searchDocuments() {
    currentSearchFilter = document.getElementById('searchInput').value.toLowerCase();
    currentPage = 1;
    updatePublicView();
    
    const mainContent = document.querySelector('.main-content');
    if (mainContent) {
        mainContent.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    }
}

function getAllDocuments() {
    let allDocs = [];
    
    if (currentFilter === 'all') {
        allDocs = [
            ...documents.resolutions.map(d => ({...d, docType: 'Resolution', docTypeKey: 'resolutions'})),
            ...documents.orders.map(d => ({...d, docType: 'Order', docTypeKey: 'orders'})),
            ...documents.decisions.map(d => ({...d, docType: 'Decision', docTypeKey: 'decisions'}))
        ];
    } else {
        const typeNames = {
            'resolutions': 'Resolution',
            'orders': 'Order',
            'decisions': 'Decision'
        };
        allDocs = documents[currentFilter].map(d => ({
            ...d, 
            docType: typeNames[currentFilter],
            docTypeKey: currentFilter
        }));
    }
    
    if (currentYearFilter) {
        allDocs = allDocs.filter(doc => doc.year === currentYearFilter);
    }
    
    if (currentSearchFilter) {
        allDocs = allDocs.filter(doc => 
            doc.title.toLowerCase().includes(currentSearchFilter)
        );
    }
    
    allDocs.sort((a, b) => new Date(b.datePublished) - new Date(a.datePublished));
    
    return allDocs;
}

// =============================================================================
// Pagination Functions
// =============================================================================
function changePage(page) {
    const filteredDocs = getAllDocuments();
    const totalPages = Math.ceil(filteredDocs.length / ITEMS_PER_PAGE);
    
    if (typeof page === 'number') {
        currentPage = Math.max(1, Math.min(page, totalPages));
    }
    
    updatePublicView();
    
    const container = document.querySelector('#allIssuancesGrid');
    if (container) {
        container.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

function renderPagination(totalItems) {
    const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
    const paginationContainer = document.getElementById('pagination-all');
    const paginationInfo = document.getElementById('pagination-info-all');
    const paginationPages = document.getElementById('pagination-pages-all');

    if (totalItems === 0) {
        paginationContainer.style.display = 'none';
        return;
    }

    paginationContainer.style.display = 'flex';

    const start = (currentPage - 1) * ITEMS_PER_PAGE + 1;
    const end = Math.min(currentPage * ITEMS_PER_PAGE, totalItems);
    paginationInfo.textContent = `Showing ${start}-${end} of ${totalItems} documents`;

    let pagesHTML = '';
    
    pagesHTML += `<button class="pagination-btn ${currentPage === 1 ? 'active' : ''}" onclick="changePage(1)" ${currentPage === 1 ? 'disabled' : ''}>First</button>`;
    
    let startPage = Math.max(1, currentPage - Math.floor(MAX_VISIBLE_PAGES / 2));
    let endPage = Math.min(totalPages, startPage + MAX_VISIBLE_PAGES - 1);
    
    if (endPage - startPage < MAX_VISIBLE_PAGES - 1) {
        startPage = Math.max(1, endPage - MAX_VISIBLE_PAGES + 1);
    }
    
    if (startPage > 1) {
        pagesHTML += '<span class="pagination-ellipsis">...</span>';
    }
    
    for (let i = startPage; i <= endPage; i++) {
        pagesHTML += `<button class="pagination-btn ${currentPage === i ? 'active' : ''}" onclick="changePage(${i})">${i}</button>`;
    }
    
    if (endPage < totalPages) {
        pagesHTML += '<span class="pagination-ellipsis">...</span>';
    }
    
    pagesHTML += `<button class="pagination-btn ${currentPage === totalPages ? 'active' : ''}" onclick="changePage(${totalPages})" ${currentPage === totalPages ? 'disabled' : ''}>Last</button>`;

    paginationPages.innerHTML = pagesHTML;
}

// =============================================================================
// Admin tab switching
// =============================================================================
const adminNavButtons = document.querySelectorAll('.admin-nav-btn');
const adminTabContents = document.querySelectorAll('.admin-tab-content');

adminNavButtons.forEach(button => {
    button.addEventListener('click', () => {
        const targetTab = button.getAttribute('data-admin-tab');
        
        adminNavButtons.forEach(btn => btn.classList.remove('active'));
        adminTabContents.forEach(content => content.classList.remove('active'));
        
        button.classList.add('active');
        document.getElementById(targetTab).classList.add('active');
    });
});

// =============================================================================
// Modal Functions
// =============================================================================
function openLoginModal() {
    document.getElementById('loginModal').classList.add('active');
}

function closeLoginModal() {
    document.getElementById('loginModal').classList.remove('active');
}

function closeEditModal() {
    document.getElementById('editModal').classList.remove('active');
}

function openSuccessModal(title, message) {
    document.getElementById('successModalTitle').textContent = title;
    document.getElementById('successModalMessage').textContent = message;
    document.getElementById('successModal').classList.add('active');
}

function closeSuccessModal() {
    document.getElementById('successModal').classList.remove('active');
}

function openErrorModal(title, message) {
    document.getElementById('errorModalTitle').textContent = title;
    document.getElementById('errorModalMessage').textContent = message;
    document.getElementById('errorModal').classList.add('active');
}

function closeErrorModal() {
    document.getElementById('errorModal').classList.remove('active');
}

let pendingAddDocument = null;
let pendingEditDocument = null;

function openAddConfirmModal(docData) {
    pendingAddDocument = docData;
    
    const typeNames = {
        resolutions: 'Resolution & Rules',
        orders: 'Order',
        decisions: 'Decision'
    };
    
    const preview = document.getElementById('addDocumentPreview');
    preview.innerHTML = `
        <div style="margin-bottom: 1rem;">
            <span style="background: var(--primary-blue); color: white; padding: 0.25rem 0.75rem; border-radius: 20px; font-size: 0.85rem; font-weight: 600;">
                ${typeNames[docData.docType]}
            </span>
        </div>
        <div style="font-weight: 600; font-size: 1.1rem; margin-bottom: 1rem;">${docData.title}</div>
        <div style="display: grid; gap: 0.75rem; font-size: 0.9rem;">
            <div>
                <span style="font-weight: 600;">Date Docketed:</span> 
                ${new Date(docData.dateDocketed).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
            <div>
                <span style="font-weight: 600;">Date Published:</span> 
                ${new Date(docData.datePublished).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
            <div>
                <span style="font-weight: 600;">Year:</span> ${docData.year}
            </div>
            <div>
                <span style="font-weight: 600;">PDF URL:</span> 
                <a href="${docData.pdfUrl}" target="_blank" style="color: var(--primary-blue); word-break: break-all;">${docData.pdfUrl}</a>
            </div>
        </div>
    `;
    
    document.getElementById('addConfirmModal').classList.add('active');
}

function closeAddConfirmModal() {
    document.getElementById('addConfirmModal').classList.remove('active');
    pendingAddDocument = null;
}

function confirmAddDocument() {
    if (!pendingAddDocument) return;
    
    const docData = pendingAddDocument;
    
    const newDoc = {
        id: Date.now(),
        title: docData.title,
        dateDocketed: docData.dateDocketed,
        datePublished: docData.datePublished,
        pdfUrl: docData.pdfUrl,
        year: docData.year,
        addedDate: new Date().toISOString()
    };
    
    documents[docData.docType].push(newDoc);
    saveDocuments();

    populateYearSelect();
    updatePublicView();
    updateStatistics();
    updateManageDocuments();

    const form = document.querySelector('.admin-form');
    if (form) form.reset();

    closeAddConfirmModal();
    
    const typeNames = {
        resolutions: 'Resolution & Rules',
        orders: 'Order',
        decisions: 'Decision'
    };
    
    openSuccessModal(
        'Document Added Successfully!',
        `The ${typeNames[docData.docType]} "${docData.title}" has been added to the system.`
    );
}

function openEditConfirmModal(editData) {
    pendingEditDocument = editData;
    
    const typeNames = {
        resolutions: 'Resolution & Rules',
        orders: 'Order',
        decisions: 'Decision'
    };
    
    const preview = document.getElementById('editDocumentPreview');
    preview.innerHTML = `
        <div style="margin-bottom: 1rem;">
            <span style="background: var(--primary-blue); color: white; padding: 0.25rem 0.75rem; border-radius: 20px; font-size: 0.85rem; font-weight: 600;">
                ${typeNames[editData.type]}
            </span>
        </div>
        <div style="font-weight: 600; font-size: 1.1rem; margin-bottom: 1rem;">${editData.title}</div>
        <div style="display: grid; gap: 0.75rem; font-size: 0.9rem;">
            <div>
                <span style="font-weight: 600;">Date Docketed:</span> 
                ${new Date(editData.dateDocketed).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
            <div>
                <span style="font-weight: 600;">Date Published:</span> 
                ${new Date(editData.datePublished).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
            <div>
                <span style="font-weight: 600;">Year:</span> ${editData.year}
            </div>
            <div>
                <span style="font-weight: 600;">PDF URL:</span> 
                <a href="${editData.pdfUrl}" target="_blank" style="color: var(--primary-blue); word-break: break-all;">${editData.pdfUrl}</a>
            </div>
        </div>
    `;
    
    document.getElementById('editConfirmModal').classList.add('active');
}

function closeEditConfirmModal() {
    document.getElementById('editConfirmModal').classList.remove('active');
    pendingEditDocument = null;
}

function confirmEditDocument() {
    if (!pendingEditDocument) return;
    
    const editData = pendingEditDocument;
    
    const docIndex = documents[editData.type].findIndex(d => d.id === editData.id);
    if (docIndex === -1) return;
    
    const originalDoc = documents[editData.type][docIndex];
    
    documents[editData.type][docIndex] = {
        ...originalDoc,
        title: editData.title,
        dateDocketed: editData.dateDocketed,
        datePublished: editData.datePublished,
        pdfUrl: editData.pdfUrl,
        year: editData.year,
        lastModified: new Date().toISOString()
    };
    
    saveDocuments();

    populateYearSelect();
    updatePublicView();
    updateStatistics();
    updateManageDocuments();

    closeEditModal();
    closeEditConfirmModal();
    
    openSuccessModal(
        'Document Updated Successfully!',
        `The changes to "${editData.title}" have been saved.`
    );
}

let pendingDelete = null;

function openDeleteModal(type, id) {
    const doc = documents[type].find(d => d.id === id);
    if (!doc) return;
    
    pendingDelete = { type, id };
    
    const typeNames = {
        resolutions: 'Resolution',
        orders: 'Order',
        decisions: 'Decision'
    };
    
    const preview = document.getElementById('deleteDocumentPreview');
    preview.innerHTML = `
        <div style="margin-bottom: 0.5rem;">
            <span style="background: var(--primary-blue); color: white; padding: 0.25rem 0.75rem; border-radius: 20px; font-size: 0.85rem; font-weight: 600;">
                ${typeNames[type]}
            </span>
        </div>
        <div style="font-weight: 600; margin-bottom: 0.5rem;">${doc.title}</div>
        <div style="font-size: 0.9rem; color: var(--text-light);">
            Date Docketed: ${new Date(doc.dateDocketed).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
    `;
    
    document.getElementById('deleteModal').classList.add('active');
}

function closeDeleteModal() {
    document.getElementById('deleteModal').classList.remove('active');
    pendingDelete = null;
}

function confirmDelete() {
    if (!pendingDelete) return;
    
    const { type, id } = pendingDelete;
    documents[type] = documents[type].filter(doc => doc.id !== id);
    saveDocuments();
    populateYearSelect();
    updatePublicView();
    updateStatistics();
    updateManageDocuments();
    
    closeDeleteModal();
    openSuccessModal('Document Deleted', 'The document has been successfully deleted from the system.');
}

document.getElementById('loginModal').addEventListener('click', (e) => {
    if (e.target.id === 'loginModal') closeLoginModal();
});

document.getElementById('editModal').addEventListener('click', (e) => {
    if (e.target.id === 'editModal') closeEditModal();
});

document.getElementById('successModal').addEventListener('click', (e) => {
    if (e.target.id === 'successModal') closeSuccessModal();
});

document.getElementById('errorModal').addEventListener('click', (e) => {
    if (e.target.id === 'errorModal') closeErrorModal();
});

document.getElementById('addConfirmModal').addEventListener('click', (e) => {
    if (e.target.id === 'addConfirmModal') closeAddConfirmModal();
});

document.getElementById('editConfirmModal').addEventListener('click', (e) => {
    if (e.target.id === 'editConfirmModal') closeEditConfirmModal();
});

document.getElementById('deleteModal').addEventListener('click', (e) => {
    if (e.target.id === 'deleteModal') closeDeleteModal();
});

// =============================================================================
// Authentication
// =============================================================================
function handleLogin(event) {
    event.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    if (username === 'admin' && password === 'corplan1') {
        closeLoginModal();
        showAdminDashboard();
    } else {
        alert('Invalid credentials');
    }
}

function showAdminDashboard() {
    document.body.classList.add('admin-active');
    document.getElementById('adminDashboard').classList.add('active');
    loadDocuments();
}

function logout() {
    document.body.classList.remove('admin-active');
    document.getElementById('adminDashboard').classList.remove('active');
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
}

// =============================================================================
// Document CRUD Operations
// =============================================================================
async function addDocument(event) {
    event.preventDefault();
    
    const docType = document.getElementById('docType').value;
    const docTitle = document.getElementById('docTitle').value;
    const dateDocketed = document.getElementById('dateDocketed').value;
    const datePublished = document.getElementById('datePublished').value;
    const pdfUrl = document.getElementById('pdfUrl').value;
    
    const docYear = getYearFromDate(dateDocketed);
    
    const isDuplicateTitle = documents[docType].some(doc => 
        doc.title.toLowerCase().trim() === docTitle.toLowerCase().trim()
    );
    
    if (isDuplicateTitle) {
        const typeNames = {
            resolutions: 'Resolutions & Rules',
            orders: 'Orders',
            decisions: 'Decisions'
        };
        openErrorModal(
            'Duplicate Title',
            `A document with this title already exists in ${typeNames[docType]}. Please use a different title.`
        );
        return;
    }
    
    const isDuplicateUrl = ['resolutions', 'orders', 'decisions'].some(type => 
        documents[type].some(doc => doc.pdfUrl.toLowerCase().trim() === pdfUrl.toLowerCase().trim())
    );
    
    if (isDuplicateUrl) {
        openErrorModal(
            'Duplicate PDF URL',
            'This PDF URL is already used by another document. Please use a different URL.'
        );
        return;
    }
    
    const docData = {
        docType: docType,
        title: docTitle,
        dateDocketed: dateDocketed,
        datePublished: datePublished,
        pdfUrl: pdfUrl,
        year: docYear
    };
    
    openAddConfirmModal(docData);
}

function editDocument(type, id) {
    const doc = documents[type].find(d => d.id === id);
    if (!doc) return;
    
    document.getElementById('editDocType').value = type;
    document.getElementById('editDocId').value = id;
    document.getElementById('editDocTitle').value = doc.title;
    document.getElementById('editDateDocketed').value = doc.dateDocketed;
    document.getElementById('editDatePublished').value = doc.datePublished;
    document.getElementById('editPdfUrl').value = doc.pdfUrl;
    
    document.getElementById('editModal').classList.add('active');
}

async function saveEditedDocument(event) {
    event.preventDefault();
    
    const type = document.getElementById('editDocType').value;
    const id = parseInt(document.getElementById('editDocId').value);
    const newTitle = document.getElementById('editDocTitle').value;
    const newPdfUrl = document.getElementById('editPdfUrl').value;
    const newDateDocketed = document.getElementById('editDateDocketed').value;
    
    const docIndex = documents[type].findIndex(d => d.id === id);
    if (docIndex === -1) return;
    
    const newYear = getYearFromDate(newDateDocketed);
    
    const isDuplicateTitle = documents[type].some(doc => 
        doc.id !== id && doc.title.toLowerCase().trim() === newTitle.toLowerCase().trim()
    );
    
    if (isDuplicateTitle) {
        const typeNames = {
            resolutions: 'Resolutions & Rules',
            orders: 'Orders',
            decisions: 'Decisions'
        };
        openErrorModal(
            'Duplicate Title',
            `A document with this title already exists in ${typeNames[type]}. Please use a different title.`
        );
        return;
    }
    
    const isDuplicateUrl = ['resolutions', 'orders', 'decisions'].some(docType => 
        documents[docType].some(doc => 
            !(doc.id === id && docType === type) && 
            doc.pdfUrl.toLowerCase().trim() === newPdfUrl.toLowerCase().trim()
        )
    );
    
    if (isDuplicateUrl) {
        openErrorModal(
            'Duplicate PDF URL',
            'This PDF URL is already used by another document. Please use a different URL.'
        );
        return;
    }
    
    const editData = {
        type: type,
        id: id,
        title: newTitle,
        dateDocketed: newDateDocketed,
        datePublished: document.getElementById('editDatePublished').value,
        pdfUrl: newPdfUrl,
        year: newYear
    };
    
    openEditConfirmModal(editData);
}

function deleteDocument(type, id) {
    openDeleteModal(type, id);
}

// =============================================================================
// ERC Download Workflow with CAPTCHA Pause
// =============================================================================

async function downloadDocument(url, filename = 'document.pdf') {
    try {
        // Step 1: User clicks download → redirect to CAPTCHA
        alert("Redirecting to CAPTCHA verification...");
        const captchaWindow = window.open("https://www.erc.gov.ph", "_blank");

        // Step 2: Wait for user to solve CAPTCHA manually
        // (In practice, you can't bypass Cloudflare CAPTCHA automatically)
        const captchaVerified = await waitForCaptchaSolve();
        if (!captchaVerified) {
            alert("CAPTCHA not completed. Download aborted.");
            return;
        }

        // Step 3: Fetch the PDF after CAPTCHA
        const response = await fetch(url);
        if (!response.ok) throw new Error("Failed to fetch document.");
        const blob = await response.blob();

        // Step 4: Temporary preview
        const tempUrl = URL.createObjectURL(blob);
        const previewWindow = window.open(tempUrl, "_blank");

        // Step 5: User decides Save or Cancel
        const userChoice = confirm("Do you want to save this PDF?");
        if (userChoice) {
            const a = document.createElement('a');
            a.href = tempUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            alert("PDF saved successfully.");
        } else {
            URL.revokeObjectURL(tempUrl);
            if (previewWindow) previewWindow.close();
            alert("Download canceled, temporary file deleted.");
        }
    } catch (err) {
        console.error(err);
        alert("Error during download process.");
    }
}

// Simulated CAPTCHA wait (manual step)
function waitForCaptchaSolve() {
    return new Promise(resolve => {
        // Simulate user solving CAPTCHA in new tab
        setTimeout(() => {
            resolve(true); // Assume solved
        }, 5000); // wait 5 seconds
    });
}

function resetForm() {
    document.querySelector('.admin-form').reset();
}

// =============================================================================
// View Update Functions
// =============================================================================
function updatePublicView() {
    const container = document.querySelector('#allIssuancesGrid');
    if (!container) return;

    const allDocs = getAllDocuments();
    const totalItems = allDocs.length;
    
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const paginatedDocs = allDocs.slice(startIndex, endIndex);

    if (allDocs.length === 0) {
        const message = (currentYearFilter || currentSearchFilter)
            ? 'No documents match your search criteria'
            : 'No documents available';
        container.innerHTML = `<p style="text-align: center; padding: 3rem; color: var(--text-light);">${message}</p>`;
        document.getElementById('pagination-all').style.display = 'none';
        return;
    }

    container.innerHTML = paginatedDocs.map(doc => {
        const formattedDateDocketed = new Date(doc.dateDocketed).toLocaleDateString('en-US', {
            year: 'numeric', month: 'long', day: 'numeric'
        });
        const formattedDatePublished = new Date(doc.datePublished).toLocaleDateString('en-US', {
            year: 'numeric', month: 'long', day: 'numeric'
        });

        const typeBadgeColors = {
            'Resolution': 'background: rgba(126, 217, 86, 0.15); color: var(--accent-green);',
            'Order': 'background: rgba(74, 95, 157, 0.15); color: var(--primary-blue);',
            'Decision': 'background: rgba(139, 92, 246, 0.15); color: #8b5cf6;'
        };

        return `
            <div class="document-card">
                <div class="document-info">
                    <div style="margin-bottom: 0.5rem;">
                        <span style="padding: 0.25rem 0.75rem; border-radius: 12px; font-size: 0.75rem; font-weight: 600; ${typeBadgeColors[doc.docType]}">${doc.docType}</span>
                    </div>
                    <a href="${doc.pdfUrl}" class="document-title" target="_blank">
                        ${doc.title}
                    </a>
                    <div class="document-meta">
                        <div class="meta-item">
                            <span class="meta-label">Date Docketed:</span>
                            <span>${formattedDateDocketed}</span>
                        </div>
                        <div class="meta-item">
                            <span class="meta-label">Date Published:</span>
                            <span>${formattedDatePublished}</span>
                        </div>
                    </div>
                </div>
                <div>
                    <button class="download-btn" onclick="downloadDocument('${doc.pdfUrl.replace(/'/g, "\\'")}')" style="cursor: pointer;">
                        📥 Download
                    </button>
                </div>
            </div>
        `;
    }).join('');

    renderPagination(totalItems);
    applyHoverEffects();
    

    setTimeout(() => {
        observeCards();
        const cards = document.querySelectorAll('.document-card');
        cards.forEach((card, index) => {
            const rect = card.getBoundingClientRect();
            const isVisible = rect.top < window.innerHeight && rect.bottom > 0;

            if (isVisible) {
                setTimeout(() => {
                    card.style.opacity = '1';
                    card.style.transform = 'translateY(0)';
                }, index * 50);
            }
        });
    }, 100);
}

function updateStatistics() {
    document.getElementById('totalResolutions').textContent = documents.resolutions.length;
    document.getElementById('totalOrders').textContent = documents.orders.length;
    document.getElementById('totalDecisions').textContent = documents.decisions.length;
    document.getElementById('totalDocuments').textContent = 
        documents.resolutions.length + documents.orders.length + documents.decisions.length;
    
    const allDocs = [
        ...documents.resolutions.map(d => ({...d, type: 'Resolution'})),
        ...documents.orders.map(d => ({...d, type: 'Order'})),
        ...documents.decisions.map(d => ({...d, type: 'Decision'}))
    ].sort((a, b) => new Date(b.addedDate) - new Date(a.addedDate)).slice(0, 5);
    
    const activityContainer = document.getElementById('recentActivity');
    if (allDocs.length === 0) {
        activityContainer.innerHTML = '<p style="text-align: center; color: var(--text-light);">No recent activity</p>';
    } else {
        activityContainer.innerHTML = allDocs.map(doc => {
            const date = new Date(doc.addedDate).toLocaleDateString('en-US', {
                month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
            });
            return `
                <div style="padding: 1rem; border-bottom: 1px solid var(--border-color);">
                    <div style="display: flex; justify-content: space-between; align-items: start;">
                        <div>
                            <span style="background: var(--light-gray); padding: 0.25rem 0.75rem; border-radius: 20px; font-size: 0.8rem; font-weight: 600;">${doc.type}</span>
                            <p style="margin: 0.5rem 0 0 0; font-size: 0.9rem; font-weight: 600;">${doc.title.substring(0, 80)}${doc.title.length > 80 ? '...' : ''}</p>
                        </div>
                        <span style="color: var(--text-light); font-size: 0.85rem; white-space: nowrap; margin-left: 1rem;">${date}</span>
                    </div>
                </div>
            `;
        }).join('');
    }
}

function updateManageDocuments() {
    const tbody = document.getElementById('documentsTableBody');
    
    populateManageYearFilter();
    
    const filteredDocs = getFilteredManageDocuments();
    const totalItems = filteredDocs.length;
    
    const startIndex = (currentManagePage - 1) * MANAGE_ITEMS_PER_PAGE;
    const endIndex = startIndex + MANAGE_ITEMS_PER_PAGE;
    const paginatedDocs = filteredDocs.slice(startIndex, endIndex);
    
    if (filteredDocs.length === 0) {
        const message = (manageFilters.search || manageFilters.type || manageFilters.year)
            ? 'No documents match your search criteria'
            : 'No documents added yet';
        tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; padding: 2rem; color: var(--text-light);">${message}</td></tr>`;
        document.getElementById('pagination-manage').style.display = 'none';
    } else {
        tbody.innerHTML = paginatedDocs.map(doc => {
            const date = new Date(doc.datePublished).toLocaleDateString('en-US', {
                year: 'numeric', month: 'short', day: 'numeric'
            });
            return `
                <tr>
                    <td><span style="background: var(--light-gray); padding: 0.25rem 0.75rem; border-radius: 20px; font-size: 0.85rem; font-weight: 600;">${doc.typeName}</span></td>
                    <td style="max-width: 400px;">${doc.title}</td>
                    <td>${doc.year}</td>
                    <td>${date}</td>
                    <td>
                        <div class="table-actions">
                            <button class="btn-icon btn-open" onclick="downloadDocument('${doc.pdfUrl.replace(/'/g, "\\'")}')" title="Open">🔗</button>
                            <button class="btn-icon btn-edit" onclick="editDocument('${doc.type}', ${doc.id})" title="Edit">✏️</button>
                            <button class="btn-icon delete btn-delete" onclick="deleteDocument('${doc.type}', ${doc.id})" title="Delete">🗑️</button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
        
        renderManagePagination(totalItems);
    }
}

// =============================================================================
// Utility Functions
// =============================================================================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

window.addEventListener('scroll', () => {
    const scrolled = window.pageYOffset;
    const hero = document.querySelector('.hero');

    if (hero && !document.body.classList.contains('admin-active')) {
        hero.style.transform = `translateY(${scrolled * 0.3}px)`;
    }

    const cards = document.querySelectorAll('.document-card');
    cards.forEach((card, index) => {
        const rect = card.getBoundingClientRect();
        const isVisible = rect.top < window.innerHeight && rect.bottom > 0;

        if (isVisible) {
            setTimeout(() => {
                card.style.opacity = '1';
                card.style.transform = 'translateY(0)';
            }, index * 50);
        }
    });
});

// =============================================================================
// Card Animation on Scroll
// =============================================================================
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

function observeCards() {
    const cards = document.querySelectorAll('.document-card');
    cards.forEach(card => {
        observer.observe(card);
    });
}

// =============================================================================
// Initialize on Page Load
// =============================================================================
loadDocuments();
observeCards();

document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        const cards = document.querySelectorAll('.document-card');
        cards.forEach((card, index) => {
            setTimeout(() => {
                card.style.opacity = '1';
                card.style.transform = 'translateY(0)';
            }, index * 50);
        });
    }, 100);
});

window.addEventListener('load', () => {
    setTimeout(() => {
        const cards = document.querySelectorAll('.document-card');
        cards.forEach((card, index) => {
            setTimeout(() => {
                card.style.opacity = '1';
                card.style.transform = 'translateY(0)';
            }, index * 50);
        });
    }, 200);
});

/* ==========================================================================
   Theme Toggle Functionality
   Add this code to your existing script.js file
   ========================================================================== */

// Theme Toggle Function
function initThemeToggle() {
    // Get saved theme from localStorage or default to 'light'
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    // Add transition class for smooth theme change
    document.documentElement.style.transition = 'background-color 0.3s ease, color 0.3s ease';
    
    // Set new theme
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    
    // Update icon
    updateThemeIcon(newTheme);
    
    // Remove transition class after animation
    setTimeout(() => {
        document.documentElement.style.transition = '';
    }, 300);
}

function updateThemeIcon(theme) {
    const themeToggleBtn = document.getElementById('themeToggle');
    if (themeToggleBtn) {
        themeToggleBtn.innerHTML = theme === 'dark' ? '☀️' : '🌙';
        themeToggleBtn.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`);
    }
}

// Initialize theme on page load
document.addEventListener('DOMContentLoaded', function() {
    initThemeToggle();
});