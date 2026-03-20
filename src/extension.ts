import * as vscode from 'vscode';
import { SnippetManager } from './snippetManager';
import { SnippetProvider } from './snippetProvider';
import { SnippetViewProvider } from './snippetViewProvider';

export function activate(context: vscode.ExtensionContext) {
    const manager = new SnippetManager(context);
    const provider = new SnippetProvider(manager);
    const viewProvider = new SnippetViewProvider(context.extensionUri, manager);

    // Register sidebar webview
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(SnippetViewProvider.viewType, viewProvider)
    );

    // Register completion provider for all languages
    const completionDisposable = vscode.languages.registerCompletionItemProvider(
        { pattern: '**' }, 
        provider
    );

    // Commands focus the sidebar UI with new IDs
    const addClipCmd = vscode.commands.registerCommand('code-clips.addClip', () => {
        vscode.commands.executeCommand('code-clips-explorer.focus');
        viewProvider.showNewForm();
    });

    const editClipCmd = vscode.commands.registerCommand('code-clips.editClip', () => {
        vscode.commands.executeCommand('code-clips-explorer.focus');
    });

    const deleteClipCmd = vscode.commands.registerCommand('code-clips.deleteClip', () => {
        vscode.commands.executeCommand('code-clips-explorer.focus');
    });

    context.subscriptions.push(
        completionDisposable,
        addClipCmd,
        editClipCmd,
        deleteClipCmd
    );
}

export function deactivate() {}
