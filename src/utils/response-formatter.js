/**
 * Response Formatter
 * Formats search results into structured response
 */
export class ResponseFormatter {
  /**
   * Format search results
   * @param {Array} results - Database query results
   * @param {Object} metadata - Metadata about the search
   * @returns {Object} Formatted response
   */
  static formatSearchResponse(results, metadata) {
    return {
      success: true,
      data: {
        profiles: this._formatProfiles(results),
        count: results.length
      },
      metadata: {
        query: metadata.originalQuery,
        sql: metadata.generatedSQL,
        provider: metadata.provider || 'default',
        executionTime: metadata.executionTime || null,
        timestamp: new Date().toISOString()
      }
    };
  }

  /**
   * Format error response
   * @param {Error} error - Error object
   * @param {Object} metadata - Optional metadata
   * @returns {Object} Formatted error response
   */
  static formatErrorResponse(error, metadata = {}) {
    return {
      success: false,
      error: {
        message: error.message || 'An error occurred',
        type: error.name || 'Error',
        ...metadata
      },
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Format profiles from raw database results
   * Groups related data by profile_id
   * @param {Array} results - Raw database results
   * @returns {Array} Formatted profile objects
   */
  static _formatProfiles(results) {
    if (!results || results.length === 0) {
      return [];
    }

    // Group results by profile_id
    const profilesMap = new Map();

    for (const row of results) {
      const profileId = row.profile_id || row.id;
      
      if (!profileId) {
        // If no profile_id, treat each row as a separate profile
        profilesMap.set(`row_${profilesMap.size}`, this._formatSingleProfile(row));
        continue;
      }

      if (!profilesMap.has(profileId)) {
        profilesMap.set(profileId, this._initializeProfile(row));
      }

      const profile = profilesMap.get(profileId);
      this._mergeProfileData(profile, row);
    }

    return Array.from(profilesMap.values());
  }

  /**
   * Initialize a profile object from a database row
   */
  static _initializeProfile(row) {
    return {
      profile_id: row.profile_id,
      account_id: row.account_id,
      personal: {
        first_name: row.first_name,
        last_name: row.last_name,
        middle_name: row.middle_name,
        prefix: row.prefix,
        suffix: row.suffix,
        gender: row.gender,
        birth_date: row.birth_date,
        phone_mobile: row.phone_mobile,
        phone_home: row.phone_home,
        phone_emergency: row.phone_emergency,
        email_id: row.email_id,
        marital_status: row.marital_status,
        religion: row.religion,
        nationality: row.nationality,
        caste: row.caste,
        height_inches: row.height_inches,
        height_cms: row.height_cms,
        weight: row.weight,
        weight_units: row.weight_units,
        complexion: row.complexion,
        profession: row.profession,
        disability: row.disability,
        short_summary: row.short_summary,
        birth_time: row.birth_time,
        birth_pace: row.birth_pace,
        blood_group: row.blood_group,
        linkedin: row.linkedin,
        facebook: row.facebook,
        instagram: row.instagram,
        whatsapp_number: row.whatsapp_number
      },
      education: [],
      employment: [],
      family: [],
      addresses: [],
      photos: []
    };
  }

  /**
   * Format a single profile when no profile_id grouping is possible
   */
  static _formatSingleProfile(row) {
    return {
      profile_id: row.profile_id || row.id,
      account_id: row.account_id,
      personal: {
        first_name: row.first_name,
        last_name: row.last_name,
        middle_name: row.middle_name,
        gender: row.gender,
        birth_date: row.birth_date,
        email_id: row.email_id,
        ...row
      },
      education: [],
      employment: [],
      family: [],
      addresses: [],
      photos: []
    };
  }

  /**
   * Merge additional data into profile
   */
  static _mergeProfileData(profile, row) {
    // Add education if present
    if (row.profile_education_id && !profile.education.find(e => e.profile_education_id === row.profile_education_id)) {
      profile.education.push({
        profile_education_id: row.profile_education_id,
        education_level: row.education_level,
        year_completed: row.year_completed,
        institution_name: row.institution_name,
        field_of_study: row.field_of_study,
        city: row.education_city,
        state_id: row.education_state_id,
        country_id: row.education_country_id
      });
    }

    // Add employment if present
    if (row.profile_employment_id && !profile.employment.find(e => e.profile_employment_id === row.profile_employment_id)) {
      profile.employment.push({
        profile_employment_id: row.profile_employment_id,
        institution_name: row.emp_institution_name,
        job_title_id: row.job_title_id,
        other_title: row.other_title,
        start_year: row.start_year,
        end_year: row.end_year,
        city: row.emp_city,
        state_id: row.emp_state_id,
        country_id: row.emp_country_id,
        last_salary_drawn: row.last_salary_drawn
      });
    }

    // Add family reference if present
    if (row.profile_family_reference_id && !profile.family.find(f => f.profile_family_reference_id === row.profile_family_reference_id)) {
      profile.family.push({
        profile_family_reference_id: row.profile_family_reference_id,
        reference_type: row.reference_type,
        first_name: row.family_first_name,
        last_name: row.family_last_name,
        middle_name: row.family_middle_name,
        gender: row.family_gender,
        date_of_birth: row.family_date_of_birth,
        relationship: row.reference_type
      });
    }

    // Add address if present
    if (row.profile_address_id && !profile.addresses.find(a => a.profile_address_id === row.profile_address_id)) {
      profile.addresses.push({
        profile_address_id: row.profile_address_id,
        address_type: row.address_type,
        address_line1: row.address_line1,
        address_line2: row.address_line2,
        city: row.address_city,
        state: row.address_state,
        country_id: row.address_country_id,
        zip: row.address_zip
      });
    }

    // Add photo if present
    if (row.profile_photo_id && !profile.photos.find(p => p.profile_photo_id === row.profile_photo_id)) {
      profile.photos.push({
        profile_photo_id: row.profile_photo_id,
        photo_url: row.photo_url,
        photo_type: row.photo_type,
        is_primary: row.is_primary
      });
    }
  }
}

export default ResponseFormatter;

