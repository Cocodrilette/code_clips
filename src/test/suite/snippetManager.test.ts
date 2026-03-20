import * as assert from 'assert';
import mock = require('mock-require');

// Mock vscode before importing SnippetManager
mock('vscode', {
    window: {
        showErrorMessage: (msg: string) => Promise.resolve(msg),
        showInformationMessage: (msg: string) => Promise.resolve(msg)
    }
});

import { SnippetManager, Snippet } from '../../snippetManager';

// Mock VS Code ExtensionContext
const mockContext: any = {
    globalState: {
        _data: {} as Record<string, any>,
        get: function(key: string, defaultValue: any) {
            return this._data[key] || defaultValue;
        },
        update: function(key: string, value: any) {
            this._data[key] = value;
            return Promise.resolve();
        }
    }
};

describe('SnippetManager Tests', () => {
    let manager: SnippetManager;

    beforeEach(() => {
        mockContext.globalState._data = {};
        manager = new SnippetManager(mockContext);
    });

    it('should add a new snippet', async () => {
        const snippet: Snippet = { name: 'test', language: 'js', content: 'log' };
        const success = await manager.addSnippet(snippet);
        assert.strictEqual(success, true);
        assert.strictEqual(manager.getSnippets().length, 1);
    });

    it('should not add a duplicate snippet for same language', async () => {
        const snippet: Snippet = { name: 'test', language: 'js', content: 'log' };
        await manager.addSnippet(snippet);
        const success = await manager.addSnippet(snippet);
        assert.strictEqual(success, false);
        assert.strictEqual(manager.getSnippets().length, 1);
    });

    it('should allow same snippet name for different languages', async () => {
        await manager.addSnippet({ name: 'test', language: 'js', content: 'log' });
        const success = await manager.addSnippet({ name: 'test', language: 'py', content: 'print' });
        assert.strictEqual(success, true);
        assert.strictEqual(manager.getSnippets().length, 2);
    });

    it('should update an existing snippet', async () => {
        await manager.addSnippet({ name: 'test', language: 'js', content: 'old' });
        const success = await manager.updateSnippet('test', 'js', { name: 'test', language: 'js', content: 'new' });
        assert.strictEqual(success, true);
        assert.strictEqual(manager.getSnippets()[0].content, 'new');
    });

    it('should delete a snippet', async () => {
        await manager.addSnippet({ name: 'test', language: 'js', content: 'log' });
        await manager.deleteSnippet('test', 'js');
        assert.strictEqual(manager.getSnippets().length, 0);
    });
});
