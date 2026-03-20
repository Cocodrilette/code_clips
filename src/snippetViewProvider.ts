import * as vscode from 'vscode';
import { SnippetManager, Snippet } from './snippetManager';

export class SnippetViewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'code-clips-explorer';
    private _view?: vscode.WebviewView;

    constructor(
        private readonly _extensionUri: vscode.Uri,
        private readonly manager: SnippetManager
    ) {}

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken
    ) {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this._extensionUri]
        };

        webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

        webviewView.webview.onDidReceiveMessage(async (data) => {
            switch (data.type) {
                case 'saveSnippet':
                    try {
                        let success = false;
                        if (data.oldName && data.oldLanguage) {
                            success = await this.manager.updateSnippet(data.oldName, data.oldLanguage, data.snippet);
                        } else {
                            success = await this.manager.addSnippet(data.snippet);
                        }
                        if (success) {
                            this.updateView();
                        }
                    } catch (err) {
                        vscode.window.showErrorMessage(`Error saving snippet: ${err}`);
                    }
                    break;
                case 'deleteSnippet':
                    await this.manager.deleteSnippet(data.name, data.language);
                    this.updateView();
                    break;
                case 'refresh':
                    this.updateView();
                    break;
            }
        });

        this.updateView();
    }

    public updateView() {
        if (this._view) {
            const snippets = this.manager.getSnippets();
            this._view.webview.postMessage({ type: 'setSnippets', snippets });
        }
    }

    public showNewForm() {
        if (this._view) {
            this._view.show?.(true);
            this._view.webview.postMessage({ type: 'clearForm' });
        }
    }

    private _getHtmlForWebview(webview: vscode.Webview) {
        return `<!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <style>
                    body { padding: 10px; color: var(--vscode-foreground); font-family: var(--vscode-font-family); }
                    .form-group { margin-bottom: 15px; }
                    label { display: block; margin-bottom: 5px; font-weight: bold; }
                    input, textarea { 
                        width: 100%; 
                        padding: 8px; 
                        box-sizing: border-box; 
                        background: var(--vscode-input-background); 
                        color: var(--vscode-input-foreground); 
                        border: 1px solid var(--vscode-input-border);
                        border-radius: 2px;
                    }
                    button { 
                        width: 100%; 
                        padding: 8px; 
                        background: var(--vscode-button-background); 
                        color: var(--vscode-button-foreground); 
                        border: none; 
                        cursor: pointer;
                        border-radius: 2px;
                        margin-bottom: 5px;
                    }
                    button:hover { background: var(--vscode-button-hoverBackground); }
                    .snippet-item { 
                        padding: 10px; 
                        margin-top: 10px; 
                        background: var(--vscode-editor-background); 
                        border: 1px solid var(--vscode-widget-border);
                        border-radius: 4px;
                    }
                    .snippet-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; }
                    .snippet-name { font-weight: bold; color: var(--vscode-symbolIcon-propertyForeground); }
                    .snippet-lang { font-size: 0.8em; color: var(--vscode-descriptionForeground); }
                    .actions { display: flex; gap: 5px; margin-top: 5px; }
                    .edit-btn { background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); }
                    .delete-btn { background: #d73a49; color: white; }
                    hr { border: 0; border-top: 1px solid var(--vscode-widget-border); margin: 20px 0; }
                    #cancelBtn { display: none; background: transparent; border: 1px solid var(--vscode-button-background); color: var(--vscode-button-background); }
                </style>
            </head>
            <body>
                <h3 id="formTitle">New Clip</h3>
                <input type="hidden" id="oldName">
                <input type="hidden" id="oldLang">
                
                <div class="form-group">
                    <label>Name</label>
                    <input type="text" id="name" placeholder="e.g. log">
                </div>
                <div class="form-group">
                    <label>Language ID</label>
                    <input type="text" id="lang" placeholder="e.g. javascript">
                </div>
                <div class="form-group">
                    <label>Content</label>
                    <textarea id="content" rows="4" placeholder="console.log('\${1:val}');"></textarea>
                </div>
                <button id="saveBtn">Save Clip</button>
                <button id="cancelBtn">Cancel Edit</button>

                <hr/>
                <div style="display:flex; justify-content: space-between; align-items: center;">
                    <h3>My Clips</h3>
                    <button id="refreshBtn" style="width: auto; padding: 2px 10px;">Refresh</button>
                </div>
                <div id="snippetsList"></div>

                <script>
                    const vscode = acquireVsCodeApi();
                    let currentSnippets = [];

                    document.getElementById('saveBtn').addEventListener('click', () => {
                        const name = document.getElementById('name').value;
                        const language = document.getElementById('lang').value;
                        const content = document.getElementById('content').value;
                        const oldName = document.getElementById('oldName').value;
                        const oldLanguage = document.getElementById('oldLang').value;

                        if (name && language && content) {
                            vscode.postMessage({ 
                                type: 'saveSnippet', 
                                oldName: oldName || null,
                                oldLanguage: oldLanguage || null,
                                snippet: { name, language, content } 
                            });
                            clearForm();
                        } else {
                            if(!name) document.getElementById('name').style.borderColor = 'red';
                            if(!language) document.getElementById('lang').style.borderColor = 'red';
                            if(!content) document.getElementById('content').style.borderColor = 'red';
                            setTimeout(() => {
                                document.getElementById('name').style.borderColor = '';
                                document.getElementById('lang').style.borderColor = '';
                                document.getElementById('content').style.borderColor = '';
                            }, 2000);
                        }
                    });

                    document.getElementById('cancelBtn').addEventListener('click', clearForm);
                    document.getElementById('refreshBtn').addEventListener('click', () => {
                        vscode.postMessage({ type: 'refresh' });
                    });

                    function clearForm() {
                        document.getElementById('formTitle').innerText = 'New Clip';
                        document.getElementById('name').value = '';
                        document.getElementById('lang').value = '';
                        document.getElementById('content').value = '';
                        document.getElementById('oldName').value = '';
                        document.getElementById('oldLang').value = '';
                        document.getElementById('saveBtn').innerText = 'Save Clip';
                        document.getElementById('cancelBtn').style.display = 'none';
                    }

                    function editSnippet(index) {
                        const s = currentSnippets[index];
                        document.getElementById('formTitle').innerText = 'Edit Clip';
                        document.getElementById('name').value = s.name;
                        document.getElementById('lang').value = s.language;
                        document.getElementById('content').value = s.content;
                        document.getElementById('oldName').value = s.name;
                        document.getElementById('oldLang').value = s.language;
                        document.getElementById('saveBtn').innerText = 'Update Clip';
                        document.getElementById('cancelBtn').style.display = 'block';
                        window.scrollTo(0,0);
                    }

                    function deleteSnippet(name, language) {
                        vscode.postMessage({ type: 'deleteSnippet', name, language });
                    }

                    window.addEventListener('message', event => {
                        const message = event.data;
                        if (message.type === 'setSnippets') {
                            currentSnippets = message.snippets;
                            const list = document.getElementById('snippetsList');
                            list.innerHTML = '';
                            currentSnippets.forEach((s, index) => {
                                const div = document.createElement('div');
                                div.className = 'snippet-item';
                                div.innerHTML = \`
                                    <div class="snippet-header">
                                        <span class="snippet-name">\${s.name}</span>
                                        <span class="snippet-lang">\${s.language}</span>
                                    </div>
                                    <div class="actions">
                                        <button class="edit-btn" data-index="\${index}">Edit</button>
                                        <button class="delete-btn" data-name="\${s.name}" data-lang="\${s.language}">Delete</button>
                                    </div>
                                \`;
                                list.appendChild(div);
                            });

                            document.querySelectorAll('.edit-btn').forEach(btn => {
                                btn.addEventListener('click', () => editSnippet(btn.dataset.index));
                            });
                            document.querySelectorAll('.delete-btn').forEach(btn => {
                                btn.addEventListener('click', () => deleteSnippet(btn.dataset.name, btn.dataset.lang));
                            });
                        } else if (message.type === 'clearForm') {
                            clearForm();
                            document.getElementById('name').focus();
                        }
                    });
                </script>
            </body>
            </html>`;
    }
}
