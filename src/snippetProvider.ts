import * as vscode from 'vscode';
import { SnippetManager } from './snippetManager';

export class SnippetProvider implements vscode.CompletionItemProvider {
    constructor(private manager: SnippetManager) {}

    provideCompletionItems(
        document: vscode.TextDocument,
        position: vscode.Position,
        token: vscode.CancellationToken,
        context: vscode.CompletionContext
    ): vscode.ProviderResult<vscode.CompletionItem[] | vscode.CompletionList> {
        const snippets = this.manager.getSnippets();
        const currentLanguage = document.languageId;

        return snippets
            .filter(s => s.language === currentLanguage)
            .map(s => {
                const item = new vscode.CompletionItem(s.name, vscode.CompletionItemKind.Snippet);
                item.insertText = new vscode.SnippetString(s.content);
                item.detail = `Custom Snippet for ${s.language}`;
                item.documentation = new vscode.MarkdownString(s.content);
                return item;
            });
    }
}
