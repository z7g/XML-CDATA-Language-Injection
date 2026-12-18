const fs = require('fs');
const path = require('path');
const vscode = require('vscode');

const GRAMMAR_PATH = path.join(__dirname, 'syntaxes', 'xml-cdata-groovy.tmLanguage.json');

const LANGUAGES = {
    groovy: {
        scope: 'meta.embedded.groovy.cdata',
        includes: ['source.groovy']
    },
    javascript: {
        scope: 'meta.embedded.javascript.cdata',
        includes: ['source.js']
    },
    kotlin: {
        scope: 'meta.embedded.kotlin.cdata',
        includes: ['source.kotlin', 'source.gradle-kotlin-dsl']
    }
};

function defaultLanguageRule(language) {
    const target = LANGUAGES[language];
    return {
        'x-default-language': language,
        name: target.scope,
        begin: '(?<=<!\\[CDATA\\[)',
        end: '(?=[ \\t]*//[ \\t]*@lang[ \\t]*=|\\]\\]>)',
        patterns: target.includes.map(include => ({ include }))
    };
}

function applyDefaultLanguage() {
    const configured = vscode.workspace.getConfiguration('xmlCdataInjection').get('defaultLanguage', '');
    const language = Object.prototype.hasOwnProperty.call(LANGUAGES, configured) ? configured : '';

    let grammar;
    try {
        grammar = JSON.parse(fs.readFileSync(GRAMMAR_PATH, 'utf8'));
    } catch (error) {
        vscode.window.showErrorMessage(`Cannot read XML CDATA grammar: ${error.message}`);
        return;
    }

    const patterns = grammar.repository.cdata.patterns;
    const before = JSON.stringify(patterns);
    const withoutDefault = patterns.filter(pattern => !pattern['x-default-language']);
    grammar.repository.cdata.patterns = language
        ? [...withoutDefault, defaultLanguageRule(language)]
        : withoutDefault;

    if (JSON.stringify(grammar.repository.cdata.patterns) === before) {
        return;
    }

    try {
        fs.writeFileSync(GRAMMAR_PATH, `${JSON.stringify(grammar, null, 2)}\n`);
    } catch (error) {
        vscode.window.showErrorMessage(`Cannot write XML CDATA grammar: ${error.message}`);
        return;
    }

    vscode.window
        .showInformationMessage('XML CDATA default language changed. Reload the window to apply.', 'Reload Window')
        .then(action => {
            if (action) {
                vscode.commands.executeCommand('workbench.action.reloadWindow');
            }
        });
}

function activate(context) {
    applyDefaultLanguage();
    context.subscriptions.push(
        vscode.workspace.onDidChangeConfiguration(event => {
            if (event.affectsConfiguration('xmlCdataInjection.defaultLanguage')) {
                applyDefaultLanguage();
            }
        })
    );
}

module.exports = { activate };
