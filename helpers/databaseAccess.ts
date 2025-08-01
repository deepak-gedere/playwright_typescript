import * as sql from 'mssql'; // Assuming you have mssql imported
// Define WbsData interface and sqlConfig if not already
export interface WbsData {
    id: number; // Added the 'id' property
    wbsName: string;
}

// Assuming sqlConfig is defined elsewhere
const sqlConfig = {
    user: 'yma',
    password: 'sasasa',
    server: '152.67.16.70',
    database: 'GePS_HOPES_YIL_PreTest',
    options: {
        // encrypt: true,
        trustServerCertificate: true
    }
};

export async function getWbsForProjectFromDb(projectId: string): Promise<WbsData[]> {
    let pool;
    try {
        pool = await sql.connect(sqlConfig);
        const request = pool.request();

        // Parameter for projectId (which is a string, as per your function signature)
        // Ensure that the actual `ProjectId` column in your database is also a string type (e.g., VARCHAR, NVARCHAR).
        // If 'projectId' from the function argument CAN be a number, then determine the correct SQL type.
        // For 'E330772R00', NVarChar is appropriate if the DB column is also string.
        request.input('projectIdParam', sql.NVarChar, projectId);

        const result = await request.query`
           SELECT
                WBS.Id,    -- Now selecting the Id column
                WBS.code AS wbsName
            FROM
                workbreakdownStructures AS WBS
            WHERE
                WBS.ProjectId = (
                    SELECT Id
                    FROM Projects
                    WHERE Code = @projectIdParam
                )
            ORDER BY
                WBS.Id; -- Sorting by the Id column
        `;
        return result.recordset as WbsData[];
    } catch (err: any) { // Use 'any' for the catch error type for broader compatibility
        console.error("Database query failed:", err);
        throw new Error(`Failed to fetch WBS data for project ${projectId} from database: ${err.message || err}`);
    } finally {
        if (pool) {
            await pool.close(); // Ensure pool is closed
        }
    }
}