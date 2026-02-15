var XMPUtils = (function () {

    function createXMPPacket(props) {
        var str = '';
        str += '<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="XMP Core 5.6.0">';
        str += ' <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">';

        // Dublin Core Schema
        str += '  <rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/">';
        str += '   <dc:format>image/jpeg</dc:format>';

        if (props.title) {
            str += '   <dc:title><rdf:Alt><rdf:li xml:lang="x-default">' + escapeXML(props.title) + '</rdf:li></rdf:Alt></dc:title>';
        }

        if (props.description) {
            str += '   <dc:description><rdf:Alt><rdf:li xml:lang="x-default">' + escapeXML(props.description) + '</rdf:li></rdf:Alt></dc:description>';
        }

        if (props.author) {
            str += '   <dc:creator><rdf:Seq><rdf:li>' + escapeXML(props.author) + '</rdf:li></rdf:Seq></dc:creator>';
        }

        if (props.copyright) {
            str += '   <dc:rights><rdf:Alt><rdf:li xml:lang="x-default">' + escapeXML(props.copyright) + '</rdf:li></rdf:Alt></dc:rights>';
        }

        if (props.keywords) {
            var tags = props.keywords.split(',').map(s => s.trim()).filter(s => s);
            if (tags.length > 0) {
                str += '   <dc:subject><rdf:Bag>';
                tags.forEach(function (tag) {
                    str += '<rdf:li>' + escapeXML(tag) + '</rdf:li>';
                });
                str += '   </rdf:Bag></dc:subject>';
            }
        }
        str += '  </rdf:Description>';

        // Photoshop Schema
        str += '  <rdf:Description rdf:about="" xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/">';
        if (props.author) str += '   <photoshop:AuthorsPosition>Photographer</photoshop:AuthorsPosition>';
        if (props.caption) str += '   <photoshop:Headline>' + escapeXML(props.caption) + '</photoshop:Headline>';
        str += '  </rdf:Description>';

        // Iptc4xmpCore Schema
        str += '  <rdf:Description rdf:about="" xmlns:Iptc4xmpCore="http://iptc.org/std/Iptc4xmpCore/1.0/xmlns/">';
        if (props.geo) {
            // Basic location string support provided by previous tool updates
            str += '   <Iptc4xmpCore:Location>' + escapeXML(props.geo) + '</Iptc4xmpCore:Location>';
        }
        str += '  </rdf:Description>';

        str += ' </rdf:RDF>';
        str += '</x:xmpmeta>';

        // Wrap in standard packet wrapper
        var packet = '<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>' + str + '<?xpacket end="w"?>';
        return packet;
    }

    function escapeXML(str) {
        if (!str) return "";
        return str.replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }

    function insertXMP(dataURL, props) {
        var raw = atob(dataURL.split(',')[1]);
        var xmpStr = createXMPPacket(props);

        // 1. Strings in JS are UTF-16. 
        // 2. XMP packet MUST be UTF-8.
        // 3. btoa() expects a "binary string" (Latin1 range).
        // SOLUTION: Encode UTF-16 string -> UTF-8 binary string
        var utf8Str = unescape(encodeURIComponent(xmpStr));

        // Construct the App1 Segment for XMP
        // Marker: FF E1
        // Length: 2 bytes
        // Namespace: http://ns.adobe.com/xap/1.0/\0
        // Payload: utf8Str

        var header = "http://ns.adobe.com/xap/1.0/\x00";
        var len = 2 + header.length + utf8Str.length;
        var lenBytes = String.fromCharCode((len >> 8) & 0xFF, len & 0xFF);

        var segment = "\xFF\xE1" + lenBytes + header + utf8Str;

        // Insert after SOI (FF D8)
        var processed = raw.substring(0, 2) + segment + raw.substring(2);

        return "data:image/jpeg;base64," + btoa(processed);
    }

    function extractXMP(dataURL) {
        try {
            var raw = atob(dataURL.split(',')[1]);
            var header = "http://ns.adobe.com/xap/1.0/\x00";
            var start = raw.indexOf(header);

            if (start === -1) return null;

            // XMP packet starts after header
            var xmpContentStart = start + header.length;
            // Find end of packet
            var end = raw.indexOf("<?xpacket end=", xmpContentStart);
            if (end === -1) end = raw.length; // Fallback

            var xmpStr = raw.substring(xmpContentStart, end + 20); // Include footer
            // Clean up binary junk if any
            xmpStr = xmpStr.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]+/g, '');

            // Decode UTF-8 correctly
            try {
                xmpStr = decodeURIComponent(escape(xmpStr));
            } catch (e) {
                // Ignore if already plain
            }

            // Simple Regex extraction (XML parsing is heavy without DOMParser for strings in some contexts, but DOMParser is best)
            var parser = new DOMParser();
            var xmlDoc = parser.parseFromString(xmpStr, "text/xml");

            function getTag(ns, tag) {
                var els = xmlDoc.getElementsByTagNameNS(ns, tag);
                if (els.length > 0) return els[0].textContent;
                // Try standard tag name if NS fails
                var k = xmlDoc.getElementsByTagName(tag); // fallback
                if (k.length > 0) return k[0].textContent;
                var k2 = xmlDoc.getElementsByTagName(ns + ":" + tag);
                if (k2.length > 0) return k2[0].textContent;
                return null;
            }

            var res = {};

            // Dublin Core
            var title = getTag("http://purl.org/dc/elements/1.1/", "title");
            if (title) res.title = title.trim();

            var desc = getTag("http://purl.org/dc/elements/1.1/", "description");
            if (desc) res.description = desc.trim();

            var creator = getTag("http://purl.org/dc/elements/1.1/", "creator");
            if (creator) res.author = creator.trim();

            var rights = getTag("http://purl.org/dc/elements/1.1/", "rights");
            if (rights) res.copyright = rights.trim();

            // Keywords (Subject -> Bag -> li)
            var subject = xmlDoc.getElementsByTagNameNS("http://purl.org/dc/elements/1.1/", "subject");
            if (subject.length > 0) {
                var lis = subject[0].getElementsByTagName("rdf:li");
                var keys = [];
                for (var i = 0; i < lis.length; i++) keys.push(lis[i].textContent);
                if (keys.length > 0) res.keywords = keys.join(', ');
            }

            // Photoshop
            var headline = getTag("http://ns.adobe.com/photoshop/1.0/", "Headline");
            if (headline) res.caption = headline.trim();

            // Location
            var loc = getTag("http://iptc.org/std/Iptc4xmpCore/1.0/xmlns/", "Location");
            if (loc) res.geo = loc.trim();

            return res;

        } catch (e) {
            console.error("XMP Extraction Error", e);
            return null;
        }
    }

    return {
        insertXMP: insertXMP,
        extractXMP: extractXMP
    };

})();
