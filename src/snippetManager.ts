import * as vscode from 'vscode';

export interface Snippet {
    name: string;
    language: string;
    content: string;
}

export class SnippetManager {
    private static readonly KEY = 'code-clips.data';

    constructor(private context: vscode.ExtensionContext) {}

    getSnippets(): Snippet[] {
        return this.context.globalState.get<Snippet[]>(SnippetManager.KEY, []);
    }

    async addSnippet(snippet: Snippet): Promise<boolean> {
        const snippets = this.getSnippets();
        const exists = snippets.find(s => s.name === snippet.name && s.language === snippet.language);
        if (exists) {
            vscode.window.showErrorMessage(`Snippet '${snippet.name}' already exists for language '${snippet.language}'.`);
            return false;
        }
        snippets.push(snippet);
        await this.context.globalState.update(SnippetManager.KEY, snippets);
        return true;
    }

    async updateSnippet(oldName: string, oldLanguage: string, updated: Snippet): Promise<boolean> {
        const snippets = this.getSnippets();
        const index = snippets.findIndex(s => s.name === oldName && s.language === oldLanguage);
        if (index === -1) {
            vscode.window.showErrorMessage(`Snippet not found.`);
            return false;
        }

        // Check uniqueness if name or language changed
        if (oldName !== updated.name || oldLanguage !== updated.language) {
            const conflict = snippets.find(s => s.name === updated.name && s.language === updated.language);
            if (conflict) {
                vscode.window.showErrorMessage(`Snippet '${updated.name}' already exists for language '${updated.language}'.`);
                return false;
            }
        }

        snippets[index] = updated;
        await this.context.globalState.update(SnippetManager.KEY, snippets);
        return true;
    }

    async deleteSnippet(name: string, language: string): Promise<void> {
        const snippets = this.getSnippets();
        const filtered = snippets.filter(s => !(s.name === name && s.language === language));
        await this.context.globalState.update(SnippetManager.KEY, filtered);
    }
}
