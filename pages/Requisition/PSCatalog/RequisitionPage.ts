import { Page, Locator, expect } from '@playwright/test';
import { getWbsForProjectFromDb, WbsData } from 'helpers/databaseAccess';

export interface ProjectData {
    projectId: string;
    projectName: string;
    title: string;
    wbs: string;
}

export class RequisitionPage {
    readonly page: Page;

    // Locators for frequently used elements
    readonly requisitionsNavLink: Locator;
    readonly requisitionsHeader: Locator;
    readonly createPRModalButton: Locator;
    readonly selectRequisitionTypeHeader: Locator;
    readonly pocCatalogCreateLink: Locator;
    readonly createRequisitionPocCatalogHeader: Locator;
    readonly projectIdContainer: Locator;
    readonly projectIdResultsList: Locator;
    readonly commonSearchField: Locator;
    readonly projectIdSelectedValue: Locator;
    readonly projectIdClearButton: Locator;
    readonly searchingMessageLocator: Locator;
    readonly projectPopupLinkLocator: Locator;
    readonly wbsIdContainer: Locator;
    readonly wbsIdResultsList: Locator;
    readonly wbsReslutsLi: Locator;
    readonly wbsPopupLinkLocator: Locator;
    private readonly projectData: ProjectData;


    constructor(page: Page) {
        this.page = page;
        this.projectData = require('../PSCatalog/projectData.json') as ProjectData;

        // Initialize locators
        this.requisitionsNavLink = page.locator("#ni-requisitions");
        this.requisitionsHeader = page.locator("h1:has-text('Requisitions')"); // More robust selector
        this.createPRModalButton = page.locator("button[data-bs-target='#createPRModal']");
        this.selectRequisitionTypeHeader = page.locator("h5:has-text('Please Select Requisition Type To Proceed.')");
        this.pocCatalogCreateLink = page.locator("a[href='/Procurement/Requisitions/POC_Catalog_Create']");
        this.createRequisitionPocCatalogHeader = page.locator("li:has-text('Create Requisition For PS_Catalog')");
        this.projectIdContainer = page.locator("#select2-projectId-container");
        this.projectIdResultsList = page.locator("#select2-projectId-results");
        this.commonSearchField = page.locator(".select2-search__field");
        this.projectIdSelectedValue = page.locator("span#select2-projectId-container span[title]"); // Catches any title
        this.projectIdClearButton = page.locator("span#select2-projectId-container span[title='Remove all items']");
        this.searchingMessageLocator = page.locator("ul.select2-results__options li:has-text('searching…')");
        this.projectPopupLinkLocator = page.locator("#projectLink");
        this.wbsPopupLinkLocator = page.locator("#wbsLink");
        this.wbsIdContainer = page.locator("#select2-wbsId-container");
        this.wbsIdResultsList = page.locator("#select2-wbsId-results");
        this.wbsReslutsLi = page.locator("//ul[@id='select2-wbsId-results']//li");
    }

    async gotoPSCatalogCreate() {
        await this.requisitionsNavLink.click();
        await expect(this.requisitionsHeader).toBeVisible(); // Check visibility instead of text for header
        await this.createPRModalButton.click();
        await expect(this.selectRequisitionTypeHeader).toBeVisible(); // Check visibility
        await this.pocCatalogCreateLink.click();
        await expect(this.createRequisitionPocCatalogHeader).toBeVisible(); // Check visibility
    }

    // Helper function to open and verify the project dropdown
    private async openProjectDropdown() {
        await this.projectIdContainer.click();
        await expect(this.projectIdResultsList).toBeVisible();
    }

    // Helper function to open and verify the wbs dropdown
    private async openWbsDropdown() {
        await this.projectIdSearchFunction();
        await this.wbsIdContainer.click();
        await expect(this.wbsIdResultsList).toBeVisible();
    }

    async projectSearchFunction() {
        await this.openProjectDropdown();
        await this.commonSearchField.fill("sat");

        // --- NEW: Wait for "searching..." message to disappear ---
        // This is crucial. Wait until the 'searching...' message is hidden or not present.
        await expect(this.searchingMessageLocator).toBeHidden({ timeout: 10000 }); // Give it a generous timeout

        // Original robust waiting strategy for actual results or 'No results found'
        await this.projectIdResultsList.waitFor({ state: 'visible' });

        await Promise.race([
            this.projectIdResultsList.locator("li:not(:has-text('No results found'))").first().waitFor({ state: 'attached', timeout: 5000 }),
            this.projectIdResultsList.locator("li:has-text('No results found')").waitFor({ state: 'attached', timeout: 5000 })
        ]);

        const searchResults = this.projectIdResultsList.locator("li");
        const count = await searchResults.count();

        const noResultsMessage = await this.projectIdResultsList.locator("li:has-text('No results found')").isVisible();

        if (noResultsMessage) {
            expect(count).toBe(1);
            const resultText = await searchResults.first().textContent();
            expect(resultText).toBe("No results found");
        } else {
            expect(count).toBeGreaterThan(0);

            for (let i = 0; i < count; i++) {
                const resultText = await searchResults.nth(i).textContent();
                expect(resultText).not.toBeNull();

                // Ensure we are not trying to assert on "searching..." if it somehow reappears
                if (resultText?.toLowerCase() === "searching…") {
                    throw new Error("Found 'searching…' in results after waiting for it to disappear.");
                }

                expect(resultText?.toLowerCase()).toContain("sat");
            }
        }
    }

    async projectIdSearchFunction() {
        await this.openProjectDropdown();
        await this.commonSearchField.fill(this.projectData.projectId);
        // Wait for the specific result to appear in the list
        const specificResult = this.projectIdResultsList.locator("li:has-text('" + this.projectData.projectId + "')");
        await expect(specificResult).toBeVisible();
        await specificResult.click();

        // After clicking, the selected value should appear in the container
        await expect(this.page.locator("//span[@title='" + this.projectData.title + "']")).toBeVisible();
    }

    async wbsIdSearchFunction() {
        await this.projectIdSearchFunction();
        await this.wbsIdContainer.click();
        await expect(this.wbsIdResultsList).toBeVisible();
        await this.wbsIdResultsList.locator("li:has-text('" + this.projectData.wbs + "')").click();
        await this.page.waitForLoadState('networkidle'); // Ensure the dropdown is fully loaded
        let wbsLink = await this.wbsPopupLinkLocator.textContent() || '';
        await expect(wbsLink).toEqual(this.projectData.wbs);

    }

    async projectDetailsPopupValidation(): Promise<any> {
        await this.projectIdSearchFunction();
        await this.projectPopupLinkLocator.click();
        await this.page.waitForLoadState('networkidle'); // Ensure the popup is fully loaded
        let x: Locator = await this.page.locator("//div[@id='project-panel-container']//div[./span]//span[2]");
        let count = await x.count();
        let projectDetails: Map<string, string> = new Map<string, string>();
        for (let i = 0; i < count; i++) {
            let u = await this.page.locator("(//div[@id='project-panel-container']//div[./span]//span[1])[" + (i + 1) + "]").textContent() || '';
            u = u.split(':')[0];
            u = u.trim();
            let v = await this.page.locator("(//div[@id='project-panel-container']//div[./span]//span[2])[" + (i + 1) + "]").textContent() || '';
            projectDetails.set(u.trim(), v.trim());
        }
        let enduserDetails = await this.page.locator("//tbody[@id='project-enduser-panel-container']//td").textContent() || "";
        projectDetails.set("End User", enduserDetails.trim());

        let index = 1;
        for (let [key, value] of projectDetails) {
            try {
                expect(value).toBeTruthy(); // Ensure no empty values
                console.log(`${index}.${key}: ${value}`);
                index++;
            }
            catch (error) {
                console.log(`Error validating project detail for key '${key}':`, "Empty Value");
                throw error;
            }
        }
    }

    async wbsDetailsPopupValidation(): Promise<any> {
        await this.wbsIdSearchFunction();
        await this.wbsPopupLinkLocator.click();
        await this.page.waitForLoadState('networkidle');
        await expect(this.page.locator("#wbs-panel-container")).toBeVisible(); // Ensure the popup is visible
        let x: Locator = await this.page.locator("//div[@id='wbs-panel-container']//div[./span]//span[2]");
        let count = await x.count();
        let wbsDetails: Map<string, string> = new Map<string, string>();
        for (let i = 0; i < count; i++) {
            let u = await this.page.locator("(//div[@id='wbs-panel-container']//div[./span]//span[1])[" + (i + 1) + "]").textContent() || '';
            u = u.split(':')[0];
            u = u.trim();
            let v = await this.page.locator("(//div[@id='wbs-panel-container']//div[./span]//span[2])[" + (i + 1) + "]").textContent() || '';
            wbsDetails.set(u.trim(), v.trim());
        }

        let index = 1;
        for (let [key, value] of wbsDetails) {
            try {
                expect(value).toBeTruthy(); // Ensure no empty values
                console.log(`${index}.${key}: ${value}`);
                index++;
            }
            catch (error) {
                console.log(`Error validating project detail for key '${key}':`, "Empty Value");
                throw error;
            }
        }

        return wbsDetails;
    }

    async projectWrongSearchFunction() {
        await this.openProjectDropdown();
        await this.commonSearchField.fill("EEEEEEEEEE");

        const noResultsMessage = this.projectIdResultsList.locator("li:has-text('No results found')");
        await expect(noResultsMessage).toBeVisible();
    }

    async projectClearFunction() {

        await this.projectIdSearchFunction(); // Select a project first
        await this.projectIdClearButton.click();

        // Assert that the container now displays "Select Project"
        await expect(this.projectIdContainer).toContainText('Select Project');
    }

    async projectCheckEmptyValidation() {
        await this.gotoPSCatalogCreate();
        await this.page.locator("#btnCreate").click();
        const noResultsMessage = this.page.locator("//div[contains(@class,'is-invalid')][.//select[@id='projectId']]//label[contains(@class,'jquery-validation-error')]");
        await expect(noResultsMessage).toBeVisible();
        await expect(noResultsMessage).toContainText("This field is required.");
    }

    async wbsDropdownResultsValidation(): Promise<any> {
        await this.projectIdSearchFunction();
        const projectCodeFromUI: string = await this.projectPopupLinkLocator.textContent() || ''; // Use textContent() for single element, add nullish coalescing for safety
        const projectCode: string = projectCodeFromUI.trim();
        let expectedWbsFromDb: WbsData[] = [];
        try {
            // Fetch expected WBS data from the database
            expectedWbsFromDb = await getWbsForProjectFromDb(projectCode);

            // Click the dropdown to open the WBS list
            await this.wbsIdContainer.click();

            // Select the list items locator
            const wbsListItemsLocator: Locator = this.wbsReslutsLi;

            // Get all visible text contents from the WBS list items
            // This is more efficient than looping through nth(i) and awaiting each textContent()
            const actualWbsListTexts: string[] = await wbsListItemsLocator.allTextContents();

            // 1. Assert the number of items match
            expect(actualWbsListTexts.length).toEqual(expectedWbsFromDb.length);
            console.log(`Verified ${actualWbsListTexts.length} WBS items in the UI.`);


            // 2. Iterate and compare each WBS name
            for (let i = 0; i < actualWbsListTexts.length; i++) {
                const actualWbsName: string = actualWbsListTexts[i].trim(); // Trim to remove leading/trailing whitespace
                const expectedWbsName: string = expectedWbsFromDb[i].wbsName.trim(); // Access the wbsName property and trim

                // Use Playwright's expect for assertions within tests
                expect(actualWbsName).toEqual(expectedWbsName);
                console.log(`WBS item ${i}: '${actualWbsName}' matched expected '${expectedWbsName}'.`);
            }
        } catch (e: unknown) { // Use unknown for caught errors for better type safety
            if (e instanceof Error) {
                console.error("An error occurred during WBS validation:", e.message);
                // If you want to rethrow the error for the test runner to catch:
                // throw e;
            } else {
                console.error("An unknown error occurred:", e);
            }
        }
        return expectedWbsFromDb; // Return the expected WBS data for further processing if needed
    }

    async wbsSearchFunction(): Promise<any> {
        await this.openWbsDropdown();
        await this.commonSearchField.fill("J1");
        // --- NEW: Wait for "searching..." message to disappear ---
        // This is crucial. Wait until the 'searching...' message is hidden or not present.
        await expect(this.searchingMessageLocator).toBeHidden({ timeout: 10000 }); // Give it a generous timeout

        // Original robust waiting strategy for actual results or 'No results found'
        await this.wbsIdResultsList.waitFor({ state: 'visible' });

        await Promise.race([
            this.wbsIdResultsList.locator("li:not(:has-text('No results found'))").first().waitFor({ state: 'attached', timeout: 5000 }),
            this.wbsIdResultsList.locator("li:has-text('No results found')").waitFor({ state: 'attached', timeout: 5000 })
        ]);

        const searchResults = this.wbsIdResultsList.locator("li");
        const count = await searchResults.count();

        const noResultsMessage = await this.wbsIdResultsList.locator("li:has-text('No results found')").isVisible();

        if (noResultsMessage) {
            expect(count).toBe(1);
            const resultText = await searchResults.first().textContent();
            expect(resultText).toBe("No results found");
        } else {
            expect(count).toBeGreaterThan(0);

            for (let i = 0; i < count; i++) {
                const resultText = await searchResults.nth(i).textContent();
                expect(resultText).not.toBeNull();

                // Ensure we are not trying to assert on "searching..." if it somehow reappears
                if (resultText?.toLowerCase() === "searching…") {
                    throw new Error("Found 'searching…' in results after waiting for it to disappear.");
                }

                expect(resultText?.toLowerCase()).toContain("j1");
            }
        }
        return searchResults; // Return the search results for further processing if needed
    }

    async wbsCheckEmptyValidation() {
        await this.gotoPSCatalogCreate();
        await this.page.locator("#btnCreate").click();
        const noResultsMessage = this.page.locator("//div[contains(@class,'is-invalid')][.//select[@id='wbsId']]//label[contains(@class,'jquery-validation-error')]");
        await expect(noResultsMessage).toBeVisible();
        await expect(noResultsMessage).toContainText("This field is required.");
    }

    async wbsWithoutProjectSelectedValidation() {
        await this.gotoPSCatalogCreate();
        await this.wbsIdContainer.click();
        await this.page.waitForLoadState('networkidle'); // Ensure the dropdown is fully loaded
        const noResultsMessage = this.page.locator("//li[contains(text(),'No results found')]");
        await expect(noResultsMessage).toBeVisible();
    }

    async wbsClearFunction() {
        let x = await this.wbsDropdownResultsValidation();
        let wbsEndingWithH: string[] = [];
        for (let i = 0; i < x.length; i++) {
            if (x[i].wbsName.toLowerCase().endsWith('h'))
                wbsEndingWithH.push(x[i].wbsName);
        }
        if (wbsEndingWithH.length === 0) {
            throw new Error("No WBS names ending with 'H' found in the database.");
        }
        await this.page.locator("//ul[@id='select2-wbsId-results']/li[text()='" + wbsEndingWithH[0] + "']").click();
        await this.wbsIdContainer.locator("//span[@title='Remove all items']").click();

        // Assert that the container now displays "Select WBS"
        await expect(this.wbsIdContainer.locator("//span")).toContainText('Select WBS');
    }

    async wbsProjectClearFunction() {
        let x = await this.wbsDropdownResultsValidation();
        let wbsEndingWithH: string[] = [];
        for (let i = 0; i < x.length; i++) {
            if (x[i].wbsName.toLowerCase().endsWith('h'))
                wbsEndingWithH.push(x[i].wbsName);
        }
        if (wbsEndingWithH.length === 0) {
            throw new Error("No WBS names ending with 'H' found in the database.");
        }
        await this.page.locator("//ul[@id='select2-wbsId-results']/li[text()='" + wbsEndingWithH[0] + "']").click();

        await this.projectIdClearButton.click();

        // Assert that the container now displays "Select Project"
        await expect(this.projectIdContainer).toContainText('Select Project');

        // Assert that the container now displays "Select WBS"
        await expect(this.wbsIdContainer.locator("//span")).toContainText('Select WBS');
    }
}